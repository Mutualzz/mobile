import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useAppStore } from "@hooks/useStores";
import type { APILinkSignal } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

export const LINK_SIGNALS_KEY = ["staff-link-signals"] as const;

const DATE_FORMAT = "MMM D, YYYY h:mm A";

export const linkSignalKey = (signal: {
  subjectType: string;
  subjectId: string;
}) => [...LINK_SIGNALS_KEY, signal.subjectType, signal.subjectId];

interface LinkSignalCardProps {
  signal: APILinkSignal;
  header?: ReactNode;
  onOpen?: () => void;
}

export const LinkSignalCard = ({
  signal,
  header,
  onOpen,
}: LinkSignalCardProps) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");

  const { mutate: markReviewed, isPending } = useMutation({
    mutationFn: () =>
      app.rest.put<APILinkSignal>(
        `/staff/child-safety/link-signals/${signal.subjectType}/${signal.subjectId}/review`,
        {},
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(linkSignalKey(signal), updated);
      queryClient.invalidateQueries({ queryKey: LINK_SIGNALS_KEY });
      queryClient.invalidateQueries({ queryKey: STAFF_QUEUE_COUNTS_KEY });
      app.toasts.success(t("linkSignals.markedReviewed"));
    },
    onError: (error) =>
      app.toasts.error(
        error instanceof Error ? error.message : t("linkSignals.errorUpdate"),
      ),
  });

  const percent = Math.round(signal.ratio * 100);
  const statKey =
    signal.subjectType === "space"
      ? "linkSignals.messageStats"
      : "linkSignals.postStats";

  const card = (
    <Paper variant="plain" p={3} gap={1} style={{ borderRadius: 10 }}>
      <Box
        flexDirection="row"
        justifyContent="space-between"
        alignItems="flex-start"
        gap={2}
      >
        <Box flex={1}>
          {header ?? (
            <Typography level="body-sm" weight={700}>
              {t("linkSignals.title")}
            </Typography>
          )}
        </Box>
        <Typography
          level="body-xs"
          weight={700}
          color={signal.flagged ? "danger" : undefined}
          textColor={signal.flagged ? undefined : "muted"}
        >
          {signal.flagged ? `${percent}%` : t("linkSignals.notFlagged")}
        </Typography>
      </Box>

      <Typography level="body-sm">
        {t(statKey, {
          count: signal.bareLinkCount,
          total: signal.total,
          percent,
        })}
      </Typography>
      {signal.authors !== null && (
        <Typography level="body-xs" textColor="muted">
          {t("linkSignals.authors", { count: signal.authors })}
        </Typography>
      )}
      {signal.topDomains.length > 0 && (
        <Typography level="body-xs" textColor="muted">
          {t("linkSignals.domains", {
            domains: signal.topDomains
              .map((entry) => `${entry.domain} (${entry.count})`)
              .join(", "),
          })}
        </Typography>
      )}
      <Typography level="body-xs" textColor="muted">
        {t("linkSignals.updated", {
          date: dayjs(signal.computedAt).format(DATE_FORMAT),
        })}
        {signal.firstFlaggedAt
          ? ` · ${t("linkSignals.flaggedSince", {
              date: dayjs(signal.firstFlaggedAt).format(DATE_FORMAT),
            })}`
          : ""}
      </Typography>
      {signal.reviewedAt && (
        <Typography level="body-xs" textColor="muted">
          {t("linkSignals.reviewedBy", {
            name:
              signal.reviewedBy?.globalName ||
              signal.reviewedBy?.username ||
              "?",
            date: dayjs(signal.reviewedAt).format(DATE_FORMAT),
          })}
        </Typography>
      )}
      {signal.flagged && !signal.reviewedAt && (
        <Box flexDirection="row" mt={1}>
          <Button
            size="sm"
            color="neutral"
            variant="soft"
            disabled={isPending}
            onPress={() => markReviewed()}
          >
            {t("linkSignals.markReviewed")}
          </Button>
        </Box>
      )}
    </Paper>
  );

  if (!onOpen) return card;

  return (
    <Pressable accessibilityRole="button" onPress={onOpen}>
      {card}
    </Pressable>
  );
};
