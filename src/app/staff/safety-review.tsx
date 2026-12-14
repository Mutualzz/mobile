import { Button } from "@components/Button";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { StaffHeader } from "@components/Staff/StaffHeader";
import {
  SAFETY_REVIEW_QUERY_KEY,
  SafetyReviewCard,
} from "@components/Staff/safetyReview/SafetyReviewCard";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import type { APISafetyReviewItem } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

const PAGE_LIMIT = 50;
const queues = ["review", "failed", "removed", "cleared", "confirmed"] as const;
type Queue = (typeof queues)[number];

const StaffSafetyReviewScreen = () => {
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const [queue, setQueue] = useState<Queue>("review");

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [...SAFETY_REVIEW_QUERY_KEY, queue],
    queryFn: ({ pageParam }) =>
      app.rest.get<APISafetyReviewItem[]>("/staff/safety-review", {
        status: queue,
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

  const items = data?.pages.flat() ?? [];

  if (!isStaff) return null;

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader title={t("nav.safetyReview")} showBack backHref="/staff" />
      <ScrollView>
        <Box p={4} gap={3}>
          <Typography level="body-sm" textColor="muted">
            {t("safetyReview.notice")}
          </Typography>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Box flexDirection="row" gap={2}>
              {queues.map((value) => (
                <Button
                  key={value}
                  size="sm"
                  variant={queue === value ? "solid" : "soft"}
                  color={queue === value ? "primary" : "neutral"}
                  onPress={() => setQueue(value)}
                >
                  {t(`safetyReview.status.${value}`)}
                </Button>
              ))}
            </Box>
          </ScrollView>

          {isFetching && items.length === 0 && (
            <ListSkeleton label={t("home.loading")} count={4} lines={3} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error instanceof Error
                ? error.message
                : t("safetyReview.errorLoad")}
            </Typography>
          )}

          {!isFetching && !error && items.length === 0 && (
            <Typography level="body-sm" textColor="muted">
              {t("safetyReview.empty")}
            </Typography>
          )}

          <Box gap={2}>
            {items.map((item) => (
              <SafetyReviewCard key={item.id} item={item} />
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

export default observer(StaffSafetyReviewScreen);
