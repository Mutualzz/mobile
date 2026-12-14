import { Button } from "@components/Button";
import { SafetyReviewCover } from "@components/Message/SafetyReviewCover";
import { Paper } from "@components/Paper";
import { STAFF_QUEUE_COUNTS_KEY } from "@components/Staff/staffQueues";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import type { APISafetyReviewItem } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Image } from "expo-image";
import type { Href } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet } from "react-native";

const statusColors = {
  review: "warning",
  failed: "danger",
  removed: "danger",
  cleared: "success",
  confirmed: "neutral",
} as const;

const CLEARABLE = new Set(["review", "removed", "failed", "confirmed"]);
const PREVIEW_SIZE = 112;

export const SAFETY_REVIEW_QUERY_KEY = ["staff-safety-review"] as const;

type MediaSource = ReturnType<
  ReturnType<typeof useAppStore>["rest"]["authorizedSource"]
>;

const VideoPreview = ({ source }: { source: MediaSource }) => {
  const player = useVideoPlayer(source);
  return (
    <VideoView
      player={player}
      style={styles.preview}
      contentFit="contain"
      nativeControls
      allowsPictureInPicture={false}
    />
  );
};

const ScanPreview = observer(({ item }: { item: APISafetyReviewItem }) => {
  const app = useAppStore();
  const { t } = useTranslation(["staff", "chat"]);
  const isImage = item.contentType.startsWith("image/");
  const isVideo = item.contentType.startsWith("video/");

  if (!item.hasFile || (!isImage && !isVideo))
    return (
      <Paper
        variant="outlined"
        alignItems="center"
        justifyContent="center"
        p={1}
        style={styles.preview}
      >
        <Typography level="body-xs" textColor="muted" style={styles.centered}>
          {item.hasFile ? item.contentType : t("safetyReview.fileDeleted")}
        </Typography>
      </Paper>
    );

  const source = app.rest.authorizedSource(
    `/staff/safety-review/${item.id}/media`,
  );

  return (
    <SafetyReviewCover label={t("chat:nsfwMedia.label")} labelColor="danger">
      {isVideo ? (
        <VideoPreview source={source} />
      ) : (
        <Image source={source} style={styles.preview} contentFit="contain" />
      )}
    </SafetyReviewCover>
  );
});

export const SafetyReviewCard = observer(
  ({ item }: { item: APISafetyReviewItem }) => {
    const app = useAppStore();
    const { navigate } = useAppNavigation();
    const queryClient = useQueryClient();
    const { t } = useTranslation("staff");

    const { mutate: decide, isPending } = useMutation({
      mutationFn: (decision: "clear" | "confirm") =>
        app.rest.post<APISafetyReviewItem>(
          `/staff/safety-review/${item.id}/${decision}`,
          {},
        ),
      onSuccess: (_updated, decision) => {
        app.toasts.success(
          t(
            decision === "clear"
              ? "safetyReview.clearedToast"
              : "safetyReview.confirmedToast",
          ),
        );
        void queryClient.invalidateQueries({
          queryKey: SAFETY_REVIEW_QUERY_KEY,
        });
        void queryClient.invalidateQueries({
          queryKey: STAFF_QUEUE_COUNTS_KEY,
        });
      },
      onError: (error) =>
        app.toasts.error(
          error instanceof Error
            ? error.message
            : t("safetyReview.errorAction"),
        ),
    });

    const uploaderName =
      item.uploader?.globalName || item.uploader?.username || item.uploaderId;
    const statusColor = statusColors[item.status as keyof typeof statusColors];

    return (
      <Paper variant="plain" p={3} gap={2} style={styles.card}>
        <Box flexDirection="row" gap={3}>
          <ScanPreview item={item} />
          <Box flex={1} gap={0.5} style={styles.details}>
            <Pressable
              accessibilityRole="link"
              onPress={() =>
                navigate(`/staff/users/${item.uploaderId}` as Href)
              }
            >
              <Typography level="body-sm" weight={700} truncate="single">
                {uploaderName}
              </Typography>
            </Pressable>
            <Typography level="body-xs" weight={700} color={statusColor}>
              {t(`safetyReview.status.${item.status}`, {
                defaultValue: item.status,
              }).toUpperCase()}
            </Typography>
            <Typography level="body-xs" textColor="muted">
              {dayjs(item.createdAt).format("MMM D, YYYY h:mm A")}
            </Typography>
            <Typography level="body-xs" textColor="muted">
              {t(`safetyReview.target.${item.targetType}`)}
              {item.action
                ? ` · ${t(`safetyReview.action.${item.action}`)}`
                : ""}
            </Typography>
            {item.filename ? (
              <Typography level="body-xs" textColor="muted" truncate="single">
                {item.filename}
              </Typography>
            ) : null}
            {item.highScore !== null && item.nsfwScore !== null ? (
              <Typography level="body-xs" textColor="muted">
                {t("safetyReview.scores", {
                  high: item.highScore.toFixed(2),
                  nsfw: item.nsfwScore.toFixed(2),
                })}
              </Typography>
            ) : null}
            {item.status === "failed" && item.lastError ? (
              <Typography level="body-xs" color="danger">
                {item.lastError}
              </Typography>
            ) : null}
            {item.reviewedAt ? (
              <Typography level="body-xs" textColor="muted">
                {t("safetyReview.reviewedAt", {
                  date: dayjs(item.reviewedAt).format("MMM D, YYYY h:mm A"),
                })}
              </Typography>
            ) : null}
          </Box>
        </Box>
        <Box flexDirection="row" gap={2}>
          {CLEARABLE.has(item.status) ? (
            <Button
              size="sm"
              color="success"
              variant="soft"
              disabled={isPending}
              onPress={() => decide("clear")}
            >
              {t("safetyReview.clear")}
            </Button>
          ) : null}
          {item.status === "review" || item.status === "failed" ? (
            <Button
              size="sm"
              color="danger"
              variant="soft"
              disabled={isPending}
              onPress={() => decide("confirm")}
            >
              {t("safetyReview.confirm")}
            </Button>
          ) : null}
          {item.status === "removed" ? (
            <Button
              size="sm"
              color="neutral"
              variant="soft"
              disabled={isPending}
              onPress={() => decide("confirm")}
            >
              {t("safetyReview.keepRemoved")}
            </Button>
          ) : null}
        </Box>
      </Paper>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 10,
  },
  details: {
    minWidth: 0,
  },
  centered: {
    textAlign: "center",
  },
  preview: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: 8,
  },
});
