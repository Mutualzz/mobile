import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import type { APIAttachment } from "@mutualzz/types";
import { Box, Slider, Typography, useTheme } from "@mutualzz/ui-native";
import {
  formatBytes,
  formatMediaTime,
  getAttachmentTypeColor,
} from "@utils/attachments";
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";
import { HeadphonesIcon, PauseIcon, PlayIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { observer } from "mobx-react-lite";
import { AttachmentDownloadButton } from "./AttachmentDownloadButton";

interface Props {
  attachment: APIAttachment;
  maxWidth: number;
}

export const MessageAudioPlayer = observer(
  ({ attachment, maxWidth }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("common");
    const { theme } = useTheme();
    const player = useAudioPlayer(
      { uri: attachment.url },
      { updateInterval: 250 },
    );
    const status = useAudioPlayerStatus(player);
    const [seekPreview, setSeekPreview] = useState<number | null>(null);
    const typeColor = getAttachmentTypeColor(attachment.contentType, theme);
    const color = String(typeColor);
    const duration = status.duration || 0;
    const currentTime = seekPreview ?? status.currentTime;

    const togglePlay = () => {
      if (status.playing) {
        player.pause();
        return;
      }
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {
        return;
      });
      if (
        status.didJustFinish ||
        (duration > 0 && status.currentTime >= duration)
      )
        void player.seekTo(0);
      player.play();
    };

    return (
      <Paper
        variant="elevation"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        style={[styles.card, { width: Math.min(350, maxWidth) }]}
      >
        <Box style={styles.topRow}>
          <Box style={[styles.badge, { backgroundColor: `${color}50` }]}>
            <HeadphonesIcon size={18} weight="fill" color={color} />
          </Box>
          <Typography
            level="body-sm"
            weight={600}
            truncate="single"
            style={styles.fileName}
          >
            {attachment.filename}
          </Typography>
          <Box style={styles.downloadColumn}>
            <AttachmentDownloadButton attachment={attachment} iconSize={14} />
            <Typography level="body-xs" textColor="muted">
              {formatBytes(attachment.size)}
            </Typography>
          </Box>
        </Box>
        <Box style={styles.controlsRow}>
          <IconButton
            variant="plain"
            size="sm"
            accessibilityLabel={
              status.playing ? t("media.pause") : t("media.play")
            }
            onPress={togglePlay}
          >
            {status.playing ? (
              <PauseIcon size={16} weight="fill" />
            ) : (
              <PlayIcon size={16} weight="fill" />
            )}
          </IconButton>
          <Box style={styles.slider}>
            <Slider
              min={0}
              max={duration || 1}
              step={0.01}
              value={Math.min(currentTime, duration || 1)}
              color={typeColor}
              size="sm"
              onChange={(value) => setSeekPreview(value as number)}
              onChangeCommitted={(value) => {
                setSeekPreview(null);
                void player.seekTo(value as number);
              }}
            />
          </Box>
          <Typography level="body-xs" textColor="muted" style={styles.time}>
            {formatMediaTime(currentTime)} / {formatMediaTime(duration)}
          </Typography>
        </Box>
      </Paper>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    padding: 10,
    borderRadius: 8,
    gap: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  badge: {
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
  downloadColumn: {
    alignItems: "center",
    flexShrink: 0,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  slider: {
    flex: 1,
  },
  time: {
    flexShrink: 0,
  },
});
