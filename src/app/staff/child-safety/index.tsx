import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { ChildSafetyBadges } from "@components/Staff/childSafety/ChildSafetyBadges";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import type { APIChildSafetyIncident } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import type { Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";

const PAGE_LIMIT = 50;
const ANY = "any";
const statusValues = [ANY, "pending", "submitted", "failed"] as const;

const StaffChildSafetyScreen = () => {
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const { navigate } = useAppNavigation();

  const [status, setStatus] = useState<string>(ANY);
  const effectiveStatus = status === ANY ? undefined : status;

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["staff-child-safety", effectiveStatus],
    queryFn: ({ pageParam }) =>
      app.rest.get<APIChildSafetyIncident[]>("/staff/child-safety", {
        ...(effectiveStatus ? { status: effectiveStatus } : {}),
        ...(pageParam ? { before: pageParam } : {}),
        limit: PAGE_LIMIT,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.length === PAGE_LIMIT
        ? lastPage[lastPage.length - 1].id
        : undefined,
    enabled: isStaff,
  });

  const incidents = data?.pages.flat() ?? [];

  const statusLabel = (value: string) =>
    value === ANY
      ? t("childSafety.anyStatus")
      : t(`childSafety.status.${value as "pending"}`);

  if (!isStaff) return null;

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader title={t("nav.childSafety")} showBack backHref="/staff" />
      <ScrollView>
        <Box p={4} gap={3}>
          <Typography level="body-sm" textColor="muted">
            {t("childSafety.metadataNotice")}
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
                  {statusLabel(value)}
                </Button>
              ))}
            </Box>
          </ScrollView>

          {isFetching && incidents.length === 0 && (
            <ListSkeleton label={t("home.loading")} count={4} lines={2} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error instanceof Error
                ? error.message
                : t("childSafety.errorLoad")}
            </Typography>
          )}

          {!isFetching && !error && incidents.length === 0 && (
            <Typography level="body-sm" textColor="muted">
              {t("childSafety.empty")}
            </Typography>
          )}

          <Box gap={2}>
            {incidents.map((incident) => (
              <Pressable
                key={incident.id}
                accessibilityRole="button"
                onPress={() =>
                  navigate(`/staff/child-safety/${incident.id}` as Href)
                }
              >
                <Paper
                  variant="plain"
                  p={3}
                  gap={1}
                  style={{ borderRadius: 10 }}
                >
                  <Box
                    flexDirection="row"
                    justifyContent="space-between"
                    alignItems="flex-start"
                    gap={2}
                  >
                    <Box flex={1} gap={0.5}>
                      <Typography level="body-sm" weight={700}>
                        {incident.user?.globalName ||
                          incident.user?.username ||
                          incident.userId}
                      </Typography>
                      <Typography level="body-xs" textColor="muted">
                        {t("childSafety.incidentTitle", { id: incident.id })}
                      </Typography>
                    </Box>
                    <ChildSafetyBadges incident={incident} />
                  </Box>
                  <Typography level="body-xs" textColor="muted">
                    {dayjs(incident.uploadedAt).format("MMM D, YYYY h:mm A")}
                    {" · "}
                    {incident.mimeType}
                    {" · "}
                    {incident.route}
                  </Typography>
                </Paper>
              </Pressable>
            ))}
          </Box>

          {hasNextPage && (
            <Button
              color="neutral"
              variant="soft"
              disabled={isFetchingNextPage}
              onPress={() => fetchNextPage()}
            >
              {isFetchingNextPage ? t("home.loading") : t("home.loadMore")}
            </Button>
          )}
        </Box>
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffChildSafetyScreen);
