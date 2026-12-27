import { Paper } from "@components/Paper";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { QueuedMessageAttachment } from "@stores/objects/QueuedMessage";
import { formatBytes } from "@utils/attachments";
import { canPreviewImage } from "@utils/jxl";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { FileIcon } from "phosphor-react-native";
import { StyleSheet } from "react-native";

const PREVIEW_MAX_WIDTH = 300;
const PREVIEW_MAX_HEIGHT = 200;

interface Props {
  attachments: QueuedMessageAttachment[];
  progress: number;
}

const ProgressBar = ({ progress }: { progress: number }) => {
  const { theme } = useTheme();

  return (
    <Box
      style={[
        styles.track,
        { backgroundColor: `${String(theme.colors.surface)}88` },
      ]}
    >
      <Box
        style={[
          styles.fill,
          {
            width: `${Math.min(Math.max(progress, 0), 100)}%`,
            backgroundColor: theme.colors.primary,
          },
        ]}
      />
    </Box>
  );
};

export const PendingAttachments = observer(
  ({ attachments, progress }: Props) => {
    const { theme } = useTheme();
    const infoColor = String(theme.colors.info);

    return (
      <Box style={styles.list}>
        {attachments.map((attachment, index) => {
          const isImage = canPreviewImage(attachment.type);

          if (isImage)
            return (
              <Paper
                key={`${attachment.uri}-${index}`}
                style={styles.imageTile}
              >
                <Image
                  source={{ uri: attachment.uri }}
                  style={styles.image}
                  contentFit="contain"
                  accessibilityLabel={attachment.name}
                />
                <Box style={styles.imageProgress}>
                  <ProgressBar progress={progress} />
                </Box>
              </Paper>
            );

          return (
            <Box
              key={`${attachment.uri}-${index}`}
              style={[styles.fileTile, { borderColor: theme.colors.surface }]}
            >
              <Box style={styles.fileRow}>
                <Box
                  style={[
                    styles.fileBadge,
                    { backgroundColor: `${infoColor}22` },
                  ]}
                >
                  <FileIcon size={15} weight="fill" color={infoColor} />
                </Box>
                <Box style={styles.fileText}>
                  <Typography level="body-sm" weight={600} truncate="single">
                    {attachment.name}
                  </Typography>
                  {attachment.size !== undefined ? (
                    <Typography level="body-xs" textColor="muted">
                      {formatBytes(attachment.size)}
                    </Typography>
                  ) : null}
                </Box>
              </Box>
              <Box style={styles.fileProgress}>
                <ProgressBar progress={progress} />
              </Box>
            </Box>
          );
        })}
      </Box>
    );
  },
);

const styles = StyleSheet.create({
  list: {
    gap: 8,
    paddingBottom: 2,
    alignItems: "flex-start",
  },
  imageTile: {
    position: "relative",
    borderRadius: 6,
    overflow: "hidden",
  },
  image: {
    width: PREVIEW_MAX_WIDTH,
    maxWidth: "100%",
    height: PREVIEW_MAX_HEIGHT,
    opacity: 0.5,
  },
  imageProgress: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  track: {
    height: 3,
    borderRadius: 2,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 2,
  },
  fileTile: {
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 10,
    minWidth: 180,
    maxWidth: PREVIEW_MAX_WIDTH,
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  fileBadge: {
    width: 30,
    height: 30,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  fileText: {
    flexShrink: 1,
    minWidth: 0,
  },
  fileProgress: {
    marginTop: 6,
  },
});
