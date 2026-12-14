import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { Paper } from "@components/Paper";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { useThreadActions } from "@components/Thread/ThreadActionsPage";
import { useOpenThread } from "@hooks/useOpenThread";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { ChatsCircleIcon, ChatTeardropTextIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

const PARENT_ROW_MARGIN = 8;
const NESTED_PARENT_ROW_MARGIN = 14;
const PARENT_ROW_PADDING = 8;
const PARENT_ICON_SIZE = 16;
const CONNECTOR_WIDTH = 2;
const CONNECTOR_REACH = 10;
const CONNECTOR_RADIUS = 8;
const THREAD_ICON_SIZE = 14;
const THREAD_ROW_GAP = 4;

const connectorLeftFor = (parent: Channel) =>
  (parent.parent ? NESTED_PARENT_ROW_MARGIN : PARENT_ROW_MARGIN) +
  PARENT_ROW_PADDING +
  PARENT_ICON_SIZE / 2 -
  CONNECTOR_WIDTH / 2;

const ThreadConnector = ({
  isLast,
  lineColor,
  left,
}: {
  isLast: boolean;
  lineColor: string;
  left: number;
}) => (
  <>
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left,
        top: 0,
        height: "50%",
        width: CONNECTOR_REACH,
        borderLeftWidth: CONNECTOR_WIDTH,
        borderBottomWidth: CONNECTOR_WIDTH,
        borderColor: lineColor,
        borderBottomLeftRadius: CONNECTOR_RADIUS,
      }}
    />
    {!isLast ? (
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left,
          top: 0,
          bottom: 0,
          borderLeftWidth: CONNECTOR_WIDTH,
          borderColor: lineColor,
        }}
      />
    ) : null}
  </>
);

const ThreadRow = observer(({ thread }: { thread: Channel }) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const openThread = useOpenThread();
  const openThreadActions = useThreadActions();
  const readState = app.readStates.get(thread.id);
  const isUnread = readState?.isUnread ?? false;
  const mentionCount = readState?.displayMentionCount ?? 0;
  const active = app.viewedThreadId === thread.id;
  const highlighted = active || isUnread;
  const ThreadIcon = thread.isForumPost
    ? ChatTeardropTextIcon
    : ChatsCircleIcon;
  const name = markdownToPlainText(thread.name);

  return (
    <Pressable
      onPress={() => void openThread(thread.id)}
      onLongPress={() => openThreadActions(thread)}
      accessibilityRole="button"
      accessibilityLabel={[
        name,
        mentionCount > 0
          ? t("a11y.mentionsCount", { value: mentionCount })
          : isUnread
            ? t("a11y.unread")
            : null,
      ]
        .filter(Boolean)
        .join(", ")}
      accessibilityState={{ selected: active }}
    >
      <Paper
        variant={active ? "soft" : "plain"}
        surfaceRole={active && theme.backgroundImageUrl ? "card" : undefined}
        color={active ? theme.typography.colors.primary : undefined}
        elevation={0}
        px={1.5}
        py={1}
        gap={2}
        style={{
          borderRadius: 6,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <ThreadIcon
          size={THREAD_ICON_SIZE}
          weight={active ? "fill" : "regular"}
          color={
            highlighted
              ? theme.typography.colors.primary
              : theme.typography.colors.muted
          }
        />
        <Typography
          level="label-sm"
          textColor={highlighted ? "primary" : "secondary"}
          weight={highlighted ? 700 : 500}
          numberOfLines={1}
          style={{ flex: 1, minWidth: 0 }}
        >
          {name}
        </Typography>
        <UnreadIndicator
          mentionCount={mentionCount}
          unread={isUnread && !active}
        />
      </Paper>
    </Pressable>
  );
});

export const ChannelThreadRows = observer(({ parent }: { parent: Channel }) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const threads = app.channels.joinedActiveThreadsForParent(parent.id);
  if (threads.length === 0) return null;

  const connectorLeft = connectorLeftFor(parent);
  const lineColor = formatColor(theme.typography.colors.muted, {
    alpha: 45,
    format: "hexa",
  }) as string;

  return (
    <Box mr={4}>
      <Box
        pt={0.75}
        pointerEvents="none"
        style={{
          marginLeft: connectorLeft,
          borderLeftWidth: CONNECTOR_WIDTH,
          borderColor: lineColor,
        }}
      />
      {threads.map((thread, index) => (
        <View
          key={thread.id}
          style={{
            position: "relative",
            paddingLeft: connectorLeft + CONNECTOR_REACH + THREAD_ROW_GAP,
          }}
        >
          <Box py={0.75}>
            <ThreadRow thread={thread} />
          </Box>
          <ThreadConnector
            isLast={index === threads.length - 1}
            lineColor={lineColor}
            left={connectorLeft}
          />
        </View>
      ))}
    </Box>
  );
});
