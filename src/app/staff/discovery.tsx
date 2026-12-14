import { Button } from "@components/Button";
import { DiscoveryRequirementList } from "@components/Explore/DiscoveryRequirementList";
import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceTraitPill } from "@components/Space/SpaceTraitPill";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import type {
  APIStaffSpaceDiscoveryApplication,
  SpaceDiscoveryStatus,
} from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

const PAGE_LIMIT = 50;
const QUERY_KEY = "staff-discovery";
const REASON_MAX_LENGTH = 500;
const statusValues: SpaceDiscoveryStatus[] = [
  "pending",
  "approved",
  "rejected",
  "delisted",
  "withdrawn",
];

const statusColors: Record<
  SpaceDiscoveryStatus,
  "warning" | "success" | "danger" | "neutral"
> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  delisted: "danger",
  withdrawn: "neutral",
};

interface DiscoveryPage {
  applications: APIStaffSpaceDiscoveryApplication[];
  hasMore: boolean;
}

type DiscoveryDecision = "approve" | "reject" | "delist";

const StaffDiscoveryScreen = () => {
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SpaceDiscoveryStatus>("pending");
  const [reasons, setReasons] = useState<Record<string, string>>({});

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [QUERY_KEY, status],
    queryFn: ({ pageParam }) =>
      app.rest.get<DiscoveryPage>("/staff/discovery", {
        status,
        ...(pageParam ? { before: pageParam } : {}),
        limit: PAGE_LIMIT,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.applications[lastPage.applications.length - 1]?.id
        : undefined,
    enabled: isStaff,
  });

  const applications = data?.pages.flatMap((page) => page.applications) ?? [];

  const { mutate: decide, isPending: isDeciding } = useMutation({
    mutationKey: ["staff-discovery-decide"],
    mutationFn: ({
      applicationId,
      decision,
    }: {
      applicationId: string;
      decision: DiscoveryDecision;
    }) => {
      const reason = reasons[applicationId]?.trim();
      return app.rest.post<APIStaffSpaceDiscoveryApplication>(
        `/staff/discovery/${applicationId}/${decision}`,
        reason ? { reason } : {},
      );
    },
    onSuccess: (_application, { applicationId }) => {
      setReasons((previous) => {
        const next = { ...previous };
        delete next[applicationId];
        return next;
      });
      void queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
    },
    onError: (exception: Error) => app.toasts.error(exception.message),
  });

  if (!isStaff) return null;

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader title={t("nav.discovery")} showBack backHref="/staff" />
      <ScrollView>
        <Box p={4} gap={3}>
          <Typography level="body-sm" textColor="muted">
            {t("discovery.notice")}
          </Typography>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Box flexDirection="row" gap={2}>
              {statusValues.map((value) => (
                <Button
                  key={value}
                  size="sm"
                  variant={status === value ? "solid" : "soft"}
                  color={status === value ? "primary" : "neutral"}
                  onPress={() => setStatus(value)}
                >
                  {t(`discovery.status.${value}`)}
                </Button>
              ))}
            </Box>
          </ScrollView>

          {isFetching && applications.length === 0 ? (
            <ListSkeleton label={t("home.loading")} count={4} lines={3} />
          ) : null}

          {error ? (
            <Typography level="body-sm" color="danger">
              {error.message}
            </Typography>
          ) : null}

          {!isFetching && !error && applications.length === 0 ? (
            <Typography
              level="body-sm"
              textColor="muted"
              style={{ textAlign: "center" }}
            >
              {t("discovery.empty")}
            </Typography>
          ) : null}

          {applications.map((application) => {
            const reason = reasons[application.id] ?? "";
            const setReason = (value: string) =>
              setReasons((previous) => ({
                ...previous,
                [application.id]: value,
              }));
            const traits = application.space.traits ?? [];
            const isOpen =
              application.status === "pending" ||
              application.status === "approved";

            return (
              <Paper
                key={application.id}
                variant="soft"
                elevation={app.settings?.preferEmbossed ? 1 : 0}
                style={{ borderRadius: 10 }}
              >
                <Box p={3} gap={2}>
                  <Box flexDirection="row" alignItems="flex-start" gap={3}>
                    <SpaceIcon space={application.space} size={36} />
                    <Box gap={0.5} style={{ flex: 1, minWidth: 0 }}>
                      <Box flexDirection="row" alignItems="center" gap={1.5}>
                        <Typography
                          weight={600}
                          truncate="single"
                          style={{ flexShrink: 1 }}
                        >
                          {application.space.name}
                        </Typography>
                        <SpaceBadge flags={application.space.flags} />
                        {application.space.nsfw ? (
                          <Typography
                            level="body-xs"
                            weight="bold"
                            color="danger"
                          >
                            {tSpace("explore.nsfw")}
                          </Typography>
                        ) : null}
                      </Box>
                      <Typography level="body-xs" textColor="muted">
                        {[
                          application.user.globalName ||
                            application.user.username,
                          tSpace("roles.memberCount", {
                            count: application.space.memberCount,
                          }),
                          dayjs(application.createdAt).format(
                            "MMM D, YYYY h:mm A",
                          ),
                        ].join(" • ")}
                      </Typography>
                    </Box>
                    <Typography
                      level="body-xs"
                      weight={700}
                      color={statusColors[application.status]}
                      style={{ textTransform: "uppercase" }}
                    >
                      {t(`discovery.status.${application.status}`)}
                    </Typography>
                  </Box>

                  {application.space.description ? (
                    <Typography level="body-sm" textColor="muted">
                      {application.space.description}
                    </Typography>
                  ) : null}

                  {traits.length > 0 ? (
                    <Box flexDirection="row" flexWrap="wrap" gap={0.75}>
                      {traits.map((trait) => (
                        <SpaceTraitPill key={trait.text} trait={trait} />
                      ))}
                    </Box>
                  ) : null}

                  <Typography level="body-sm">{application.pitch}</Typography>

                  <DiscoveryRequirementList
                    requirements={application.requirements}
                  />

                  <Box flexDirection="row">
                    <Button
                      size="sm"
                      color="neutral"
                      variant="soft"
                      onPress={() =>
                        navigate({
                          pathname: "/staff/spaces/[spaceId]",
                          params: { spaceId: application.spaceId },
                        })
                      }
                    >
                      {t("report.openSpacePanel")}
                    </Button>
                  </Box>

                  {isOpen ? (
                    <>
                      <InputDefault
                        fullWidth
                        multiline
                        maxLength={REASON_MAX_LENGTH}
                        placeholder={
                          application.status === "approved"
                            ? t("discovery.delistPlaceholder")
                            : t("appeals.responsePlaceholder")
                        }
                        value={reason}
                        onChangeText={setReason}
                      />
                      <Box flexDirection="row" gap={2}>
                        {application.status === "pending" ? (
                          <>
                            <Button
                              size="sm"
                              color="success"
                              variant="soft"
                              disabled={isDeciding}
                              onPress={() =>
                                decide({
                                  applicationId: application.id,
                                  decision: "approve",
                                })
                              }
                            >
                              {t("discovery.approve")}
                            </Button>
                            <Button
                              size="sm"
                              color="danger"
                              variant="soft"
                              disabled={isDeciding}
                              onPress={() =>
                                decide({
                                  applicationId: application.id,
                                  decision: "reject",
                                })
                              }
                            >
                              {t("appeals.reject")}
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            color="danger"
                            variant="soft"
                            disabled={isDeciding || reason.trim().length === 0}
                            onPress={() =>
                              decide({
                                applicationId: application.id,
                                decision: "delist",
                              })
                            }
                          >
                            {t("discovery.delist")}
                          </Button>
                        )}
                      </Box>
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
                        status: t(`discovery.status.${application.status}`),
                        name:
                          application.reviewedBy.globalName ||
                          application.reviewedBy.username,
                      })}
                    </Typography>
                  ) : null}
                </Box>
              </Paper>
            );
          })}

          {hasNextPage ? (
            <Button
              color="neutral"
              variant="soft"
              disabled={isFetchingNextPage}
              onPress={() => void fetchNextPage()}
            >
              {isFetchingNextPage ? t("home.loading") : t("home.loadMore")}
            </Button>
          ) : null}
        </Box>
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffDiscoveryScreen);
