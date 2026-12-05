import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { reportReasonKeys } from "@mutualzz/i18n";
import { Typography } from "@mutualzz/ui-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const reportStatusColors: Record<
  string,
  "warning" | "success" | "neutral" | "danger"
> = {
  pending: "warning",
  reviewed: "success",
  dismissed: "neutral",
  actioned: "danger",
};

interface Props {
  target: { userId: string } | { spaceId: string };
}

export const StaffReportsSection = ({ target }: Props) => {
  const { t } = useTranslation("staff");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { navigate } = useAppNavigation();

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["staff-target-reports", target],
    queryFn: async ({ pageParam }) => {
      const ack = await app.gateway.listStaffReports(target, pageParam);
      if (!ack.ok) throw new Error(ack.message);
      return { reports: ack.reports, hasMore: ack.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.reports[lastPage.reports.length - 1]?.id
        : undefined,
  });

  const reports = data?.pages.flatMap((page) => page.reports) ?? [];

  if (isFetching && reports.length === 0)
    return <ListSkeleton label={t("home.loading")} count={3} lines={2} />;

  if (reports.length === 0)
    return (
      <Typography level="body-sm" textColor="muted">
        {error?.message || t("report.empty")}
      </Typography>
    );

  return (
    <View style={styles.list}>
      {reports.map((report) => {
        const reasonKey =
          reportReasonKeys[report.reason as keyof typeof reportReasonKeys];
        return (
          <Paper
            key={report.id}
            variant="soft"
            style={styles.card}
            elevation={app.settings?.preferEmbossed ? 1 : 0}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardTitle}>
                <Typography level="body-sm">
                  <Typography level="body-sm" weight={700}>
                    {reasonKey ? tCommon(reasonKey) : report.reason}
                  </Typography>
                  {" · "}
                  {t(
                    `report.targetTypes.${report.targetType}` as "report.targetTypes.message",
                  )}
                </Typography>
                <Typography level="body-xs" textColor="muted">
                  {t("report.reportedBy", {
                    name:
                      report.reporter.globalName || report.reporter.username,
                  })}
                  {" · "}
                  {dayjs(report.createdAt).format("MMM D, YYYY h:mm A")}
                </Typography>
              </View>
              <Typography
                level="body-xs"
                weight={700}
                color={reportStatusColors[report.status] ?? "neutral"}
                style={styles.status}
              >
                {t(`report.status.${report.status}` as "report.status.pending")}
              </Typography>
            </View>
            {report.description ? (
              <Typography level="body-sm" style={styles.description}>
                {report.description}
              </Typography>
            ) : null}
            <Button
              size="sm"
              color="neutral"
              variant="soft"
              style={styles.alignStart}
              onPress={() =>
                navigate({
                  pathname: "/staff/reports/[reportId]",
                  params: { reportId: report.id },
                })
              }
            >
              {t("report.viewDetails")}
            </Button>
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
    </View>
  );
};

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  card: {
    padding: 12,
    borderRadius: 10,
    gap: 6,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  status: {
    textTransform: "uppercase",
  },
  description: {
    opacity: 0.85,
  },
  alignStart: {
    alignSelf: "flex-start",
  },
});
