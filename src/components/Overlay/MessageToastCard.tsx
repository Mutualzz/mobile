import { useOpenChannel } from "@components/Inbox/InboxParts";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Message } from "@stores/objects/Message";
import { observer } from "mobx-react-lite";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Animated, PanResponder, Pressable, StyleSheet } from "react-native";

const MENTION_REGEX = /<@!?(\d+)>|<@&(\d+)>|@everyone|@here/g;
const MAX_PREVIEW_CHARS = 400;
const DISMISS_DISTANCE = 24;
const DRAG_START_DISTANCE = 6;

interface Props {
  chatMessage: Message;
  onDismiss: () => void;
}

export const MessageToastCard = observer(
  ({ chatMessage, onDismiss }: Props) => {
    const { t } = useTranslation("chat");
    const openChannel = useOpenChannel();
    const translateY = useRef(new Animated.Value(0)).current;

    const panResponder = useRef(
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dy) > DRAG_START_DISTANCE,
        onPanResponderMove: (_event, gesture) =>
          translateY.setValue(Math.min(gesture.dy, 0)),
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dy < -DISMISS_DISTANCE) {
            onDismiss();
            return;
          }
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        },
      }),
    ).current;

    const contentWithoutMentions =
      chatMessage.content?.replace(MENTION_REGEX, "") ?? "";
    const preview =
      contentWithoutMentions.length > MAX_PREVIEW_CHARS
        ? `${contentWithoutMentions.slice(0, MAX_PREVIEW_CHARS)}…`
        : contentWithoutMentions;
    const authorName =
      chatMessage.member?.displayName || chatMessage.author?.displayName;

    const open = () => {
      onDismiss();
      if (chatMessage.channelId) openChannel(chatMessage.channelId);
    };

    return (
      <Animated.View
        style={{ transform: [{ translateY }] }}
        {...panResponder.panHandlers}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t("toast.openChannel")}
          onPress={open}
        >
          <Paper elevation={3} style={styles.card}>
            <UserAvatar user={chatMessage.author ?? undefined} size="lg" />
            <Box style={styles.body}>
              <Typography level="label-sm" truncate="single">
                {authorName}
              </Typography>
              {preview.trim() === "" ? (
                <Typography level="body-sm" textColor="muted">
                  {t("toast.onlyMentioned")}
                </Typography>
              ) : (
                <Box style={styles.preview}>
                  <MarkdownRenderer role="preview" multiline value={preview} />
                </Box>
              )}
              <Typography level="body-sm" textColor="accent">
                {t("toast.openChannel")}
              </Typography>
            </Box>
          </Paper>
        </Pressable>
      </Animated.View>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  preview: {
    maxHeight: 96,
    overflow: "hidden",
  },
});
