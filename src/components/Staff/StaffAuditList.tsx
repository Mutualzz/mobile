import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import type { APIStaffAction } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { describeStaffAction } from "./staffActionLabels";

interface Props {
  queryKey: readonly unknown[];
  loadPage: (
    before?: string,
  ) => Promise<{ actions: APIStaffAction[]; hasMore: boolean }>;
}

export const StaffAuditList = ({ queryKey, loadPage }: Props) => {
  const { t } = useTranslation("staff");

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => loadPage(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.actions[lastPage.actions.length - 1]?.id
        : undefined,
  });

  const actions = data?.pages.flatMap((page) => page.actions) ?? [];

  if (isFetching && actions.length === 0)
    return <ListSkeleton label={t("home.loading")} count={3} lines={2} />;

  if (actions.length === 0)
    return (
      <Typography level="body-sm" textColor="muted">
        {error?.message || t("user.audit.empty")}
      </Typography>
    );

  return (
    <View style={styles.list}>
      {actions.map((entry) => (
        <View key={entry.id} style={styles.entry}>
          <Typography level="body-sm">
            {entry.actor.globalName || entry.actor.username}{" "}
            {describeStaffAction(entry.action, t)}
          </Typography>
          {entry.reason ? (
            <Typography level="body-sm" textColor="muted">
              {entry.reason}
            </Typography>
          ) : null}
          <Typography level="body-xs" textColor="muted">
            {dayjs(entry.createdAt).format("MMM D, YYYY h:mm A")}
          </Typography>
        </View>
      ))}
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
    </View>
  );
};

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  entry: {
    gap: 2,
  },
});
