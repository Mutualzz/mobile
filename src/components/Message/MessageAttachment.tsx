import {
  MESSAGE_LONG_PRESS_DELAY,
  useMessageLongPress,
} from "@contexts/MessageLongPress.context";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import type { APIAttachment } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { formatBytes, getAttachmentTypeColor } from "@utils/attachments";
import {
  computeContainedSize,
  getMessageGifMaxWidth,
  MESSAGE_GIF_MAX_HEIGHT,
} from "@utils/gifs";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import {
  FileIcon,
  HourglassMediumIcon,
  ShieldWarningIcon,
} from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Linking,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { AttachmentDownloadButton } from "./AttachmentDownloadButton";
import { ImageViewer } from "./ImageViewer";
import { MessageAudioPlayer } from "./MessageAudioPlayer";
import { MessageEmbedSpoiler } from "./MessageEmbedSpoiler";
import { MessageVideoPlayer } from "./MessageVideoPlayer";
import { SafetyReviewCover } from "./SafetyReviewCover";

const VIDEO_MAX_WIDTH = 400;
const VIDEO_MAX_HEIGHT = 260;
const FILE_CARD_MAX_WIDTH = 360;

interface Props {
  attachment: APIAttachment;
}

const SafetyPlaceholder = observer(({ attachment }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const columnWidth = getMessageGifMaxWidth(windowWidth);
  const removed = attachment.nsfwStatus === "removed";
  const color = String(removed ? theme.colors.danger : theme.colors.neutral);
  const BadgeIcon = removed ? ShieldWarningIcon : HourglassMediumIcon;

  const title = removed
    ? t("safetyFilter.removed")
    : attachment.nsfwStatus === "review"
      ? t("safetyFilter.underReview")
      : t("safetyFilter.checking");
  const subtitle =
    attachment.nsfwStatus === "review"
      ? t("safetyFilter.underReviewHidden")
      : attachment.filename;

  return (
    <Paper
      variant="elevation"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={2.5}
      gap={3.5}
      style={[
        styles.safetyCard,
        { maxWidth: Math.min(columnWidth, FILE_CARD_MAX_WIDTH) },
      ]}
    >
      <Box style={[styles.fileBadge, { backgroundColor: `${color}50` }]}>
        <BadgeIcon size={18} weight="fill" color={color} />
      </Box>
      <Box flex={1} style={styles.fileName}>
        <Typography level="body-sm" weight={600}>
          {title}
        </Typography>
        <Typography level="body-xs" textColor="muted" truncate="single">
          {subtitle}
        </Typography>
      </Box>
    </Paper>
  );
});

export const MessageAttachment = observer(({ attachment }: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();

  if (!attachment.nsfwStatus)
    return <AttachmentContent attachment={attachment} />;
  if (attachment.nsfwStatus === "removed" || !attachment.url)
    return <SafetyPlaceholder attachment={attachment} />;

  if (attachment.nsfwStatus === "review")
    return (
      <SafetyReviewCover>
        <AttachmentContent attachment={attachment} />
      </SafetyReviewCover>
    );

  return (
    <Box gap={1} alignItems="flex-start">
      <AttachmentContent attachment={attachment} />
      <Box flexDirection="row" alignItems="center" gap={1}>
        <HourglassMediumIcon
          size={12}
          weight="fill"
          color={String(theme.typography.colors.muted)}
        />
        <Typography level="body-xs" textColor="muted">
          {t("safetyFilter.checkingOwn")}
        </Typography>
      </Box>
    </Box>
  );
});

const AttachmentContent = observer(({ attachment }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const [viewerOpen, setViewerOpen] = useState(false);
  const onLongPress = useMessageLongPress();
  const columnWidth = getMessageGifMaxWidth(windowWidth);

  const isImage = attachment.contentType.startsWith("image/");
  const isVideo = attachment.contentType.startsWith("video/");
  const isAudio = attachment.contentType.startsWith("audio/");

  if (isImage) {
    const imageSize = computeContainedSize(
      attachment.width ?? 0,
      attachment.height ?? 0,
      columnWidth,
      MESSAGE_GIF_MAX_HEIGHT,
    );
    const label = attachment.filename?.trim() || t("a11y.imageAttachment");

    return (
      <MessageEmbedSpoiler spoiler={attachment.spoiler} borderRadius={6}>
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={label}
          onPress={() => setViewerOpen(true)}
          onLongPress={onLongPress}
          delayLongPress={MESSAGE_LONG_PRESS_DELAY}
        >
          <Image
            source={{ uri: attachment.url }}
            style={{ ...imageSize, borderRadius: 6 }}
            contentFit="contain"
            recyclingKey={attachment.id}
          />
        </Pressable>
        {viewerOpen ? (
          <ImageViewer
            attachment={attachment}
            onClose={() => setViewerOpen(false)}
          />
        ) : null}
      </MessageEmbedSpoiler>
    );
  }

  if (isVideo) {
    const videoWidth = Math.min(columnWidth, VIDEO_MAX_WIDTH);
    const aspect =
      attachment.width && attachment.height
        ? attachment.width / attachment.height
        : 16 / 9;
    const videoHeight = Math.min(
      Math.round(videoWidth / aspect),
      VIDEO_MAX_HEIGHT,
    );

    return (
      <MessageEmbedSpoiler spoiler={attachment.spoiler} borderRadius={8}>
        <Box style={[styles.videoFrame, { width: videoWidth }]}>
          <Box style={{ width: videoWidth, height: videoHeight }}>
            <MessageVideoPlayer uri={attachment.url} />
          </Box>
          <Pressable
            onLongPress={onLongPress}
            delayLongPress={MESSAGE_LONG_PRESS_DELAY}
            style={styles.videoBar}
          >
            <Typography
              level="body-xs"
              truncate="single"
              style={styles.videoName}
            >
              {attachment.filename}
            </Typography>
            <AttachmentDownloadButton
              attachment={attachment}
              iconSize={14}
              color="#ffffff"
            />
          </Pressable>
        </Box>
      </MessageEmbedSpoiler>
    );
  }

  if (isAudio)
    return (
      <MessageAudioPlayer attachment={attachment} maxWidth={columnWidth} />
    );

  const color = String(getAttachmentTypeColor(attachment.contentType, theme));

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() =>
        Linking.openURL(attachment.url).catch(() => {
          return;
        })
      }
      onLongPress={onLongPress}
      delayLongPress={MESSAGE_LONG_PRESS_DELAY}
    >
      <Paper
        variant="elevation"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        style={[
          styles.fileCard,
          { maxWidth: Math.min(columnWidth, FILE_CARD_MAX_WIDTH) },
        ]}
      >
        <Box style={[styles.fileBadge, { backgroundColor: `${color}50` }]}>
          <FileIcon size={18} weight="fill" color={color} />
        </Box>
        <Typography
          level="body-sm"
          weight={600}
          truncate="single"
          style={styles.fileName}
        >
          {attachment.filename?.trim() || t("a11y.fileAttachment")}
        </Typography>
        <Box style={styles.downloadColumn}>
          <AttachmentDownloadButton attachment={attachment} />
          <Typography level="body-xs" textColor="muted">
            {formatBytes(attachment.size)}
          </Typography>
        </Box>
      </Paper>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  videoFrame: {
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#000000",
  },
  videoBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 8,
    paddingRight: 2,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
  },
  videoName: {
    flex: 1,
    minWidth: 0,
    color: "#aaaaaa",
  },
  fileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 10,
    borderRadius: 8,
  },
  fileBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  fileName: {
    flex: 1,
    minWidth: 0,
  },
  safetyCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 8,
  },
  downloadColumn: {
    alignItems: "center",
    flexShrink: 0,
  },
});
