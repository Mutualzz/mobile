import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import type { AppealStatus } from "@mutualzz/types";
import { InputDefault, Typography } from "@mutualzz/ui-native";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

const ANY = "any";
const QUERY_KEY = "staff-applications";
const RESPONSE_MAX_LENGTH = 512;
const statusFilters = [ANY, "pending", "accepted", "rejected"] as const;
type StatusFilter = (typeof statusFilters)[number];

const statusColors: Record<AppealStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  accepted: "success",
  rejected: "danger",
};

export default observer(function StaffApplicationsScreen() {
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [responses, setResponses] = useState<Record<string, string>>({});

  const effectiveStatus = status === ANY ? undefined : status;

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [QUERY_KEY, effectiveStatus],
    queryFn: async ({ pageParam }) => {
      const ack = await app.gateway.listStaffApplications({
        status: effectiveStatus,
        before: pageParam,
      });
      if (!ack.ok) throw new Error(ack.message);
      return { applications: ack.applications, hasMore: ack.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.applications[lastPage.applications.length - 1]?.id
        : undefined,
    enabled: isStaff,
  });

  const applications = data?.pages.flatMap((page) => page.applications) ?? [];

  const { mutate: review, isPending: reviewing } = useMutation({
    mutationKey: ["staff-review-application"],
    mutationFn: async ({
      applicationId,
      accepted,
    }: {
      applicationId: string;
      accepted: boolean;
    }) => {
      const ack = await app.gateway.reviewStaffApplication(
        applicationId,
        accepted,
        responses[applicationId]?.trim() || undefined,
      );
      if (!ack.ok) throw new Error(ack.message);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
      void queryClient.invalidateQueries({ queryKey: ["staff-space"] });
      void queryClient.invalidateQueries({ queryKey: ["staff-spaces"] });
    },
    onError: (exception) =>
      app.toasts.error(exception.message || t("appeals.errorUpdate")),
  });

  if (!isStaff) return null;

  return (
    <Screen style={styles.screen}>
      <StaffHeader title={t("nav.applications")} showBack backHref="/staff" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {statusFilters.map((value) => (
            <Button
              key={value}
              size="sm"
              variant={status === value ? "solid" : "soft"}
              color={status === value ? "primary" : "neutral"}
              accessibilityState={{ selected: status === value }}
              onPress={() => setStatus(value)}
            >
              {value === ANY
                ? t("appeals.anyStatus")
                : t(`appeals.status.${value}`)}
            </Button>
          ))}
        </ScrollView>

        {isFetching && applications.length === 0 ? (
          <ListSkeleton label={t("home.loading")} count={4} lines={3} />
        ) : null}

        {!isFetching && applications.length === 0 ? (
          <Typography level="body-sm" textColor="muted" style={styles.empty}>
            {error?.message || t("applications.empty")}
          </Typography>
        ) : null}

        {applications.map((application) => (
          <Paper
            key={application.id}
            variant="soft"
            style={styles.card}
            elevation={app.settings?.preferEmbossed ? 1 : 0}
          >
            <View style={styles.cardHeader}>
              <SpaceIcon space={application.space} size={36} />
              <View style={styles.cardTitle}>
                <View style={styles.nameRow}>
                  <Typography
                    weight={600}
                    truncate="single"
                    style={styles.shrink}
                  >
                    {application.space.name}
                  </Typography>
                  <SpaceBadge flags={application.space.flags} />
                </View>
                <Typography level="body-xs" textColor="muted">
                  {[
                    application.user.globalName || application.user.username,
                    tSpace("roles.memberCount", {
                      count: application.space.memberCount,
                    }),
                    dayjs(application.createdAt).format("MMM D, YYYY h:mm A"),
                  ].join(" • ")}
                </Typography>
              </View>
              <Typography
                level="body-xs"
                weight={700}
                color={statusColors[application.status]}
                style={styles.status}
              >
                {t(`appeals.status.${application.status}`)}
              </Typography>
            </View>

            <Typography level="body-sm" style={styles.pitch}>
              {application.pitch}
            </Typography>

            <Button
              size="sm"
              color="neutral"
              variant="soft"
              style={styles.alignStart}
              onPress={() =>
                navigate({
                  pathname: "/staff/spaces/[spaceId]",
                  params: { spaceId: application.spaceId },
                })
              }
            >
              {t("report.openSpacePanel")}
            </Button>

            {application.status === "pending" ? (
              <>
                <InputDefault
                  fullWidth
                  multiline
                  maxLength={RESPONSE_MAX_LENGTH}
                  placeholder={t("appeals.responsePlaceholder")}
                  value={responses[application.id] ?? ""}
                  onChangeText={(value) =>
                    setResponses((previous) => ({
                      ...previous,
                      [application.id]: value,
                    }))
                  }
                />
                <View style={styles.actions}>
                  {app.account?.isFounder ? (
                    <Button
                      size="sm"
                      color="success"
                      variant="soft"
                      disabled={reviewing}
                      onPress={() =>
                        review({
                          applicationId: application.id,
                          accepted: true,
                        })
                      }
                    >
                      {t("appeals.accept")}
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    color="danger"
                    variant="soft"
                    disabled={reviewing}
                    onPress={() =>
                      review({
                        applicationId: application.id,
                        accepted: false,
                      })
                    }
                  >
                    {t("appeals.reject")}
                  </Button>
                </View>
              </>
            ) : null}

            {application.staffResponse ? (
              <Typography level="body-sm">
                {t("appeals.staffResponse", {
                  text: application.staffResponse,
                })}
              </Typography>
            ) : null}

            {application.reviewedBy ? (
              <Typography level="body-xs" textColor="muted">
                {t("appeals.decidedBy", {
                  status: t(`appeals.status.${application.status}`),
                  name:
                    application.reviewedBy.globalName ||
                    application.reviewedBy.username,
                })}
              </Typography>
            ) : null}
          </Paper>
        ))}

        {hasNextPage ? (
          <Button
            color="neutral"
            variant="soft"
            disabled={isFetchingNextPage}
            onPress={() => void fetchNextPage()}
            style={styles.loadMore}
          >
            {isFetchingNextPage ? t("home.loading") : t("home.loadMore")}
          </Button>
        ) : null}
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  screen: {
    flexDirection: "column",
  },
  content: {
    padding: 12,
    gap: 10,
    paddingBottom: 24,
  },
  filterRow: {
    gap: 8,
  },
  empty: {
    textAlign: "center",
    paddingVertical: 16,
  },
  card: {
    padding: 12,
    borderRadius: 10,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  cardTitle: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  shrink: {
    flexShrink: 1,
  },
  status: {
    textTransform: "uppercase",
  },
  pitch: {
    opacity: 0.85,
  },
  alignStart: {
    alignSelf: "flex-start",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  loadMore: {
    alignSelf: "center",
    marginTop: 8,
  },
});
