import { useChatPanels } from "@contexts/ChatPanels.context";
import { ChannelNameInText } from "@components/Channel/ChannelNameInText";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { DMChannelIcon } from "@components/DMChannel/DMChannelIcon";
import type { Theme } from "@emotion/react";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import type { MessageGroup as MessageGroupType } from "@stores/Message.store";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { observer } from "mobx-react-lite";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useTranslation } from "react-i18next";
import {
  AppState,
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  View,
} from "react-native";
import { useIsFocused } from "expo-router";
import { MessageGroup } from "./MessageGroup";
import { isSendFlightActive, setChatAtBottom } from "@utils/sendFlight";
import { Logger } from "@mutualzz/logger";
import { ChatListScrollView } from "@components/Keyboard/ChatListScrollView";
import {
  GifViewportContext,
  notifyGifViewportChanged,
} from "@hooks/useGifOnScreen";
import { Paper } from "@components/Paper";
import { MessageListSkeleton } from "@components/Skeletons";
import { IconButton } from "@components/IconButton";
import {
  ArrowDownIcon,
  ChatsCircleIcon,
  ChatTeardropTextIcon,
  HashIcon,
} from "phosphor-react-native";

const CHAT_DRAW_DISTANCE = Math.ceil(Dimensions.get("window").height);
interface Props {
  space?: Space | null;
  channel?: Channel | null;
}

const RETAINED_MESSAGE_COUNT = 100;
const MAX_SAVED_SCROLL_ANCHORS = 10;

interface ScrollAnchor {
  groupKey: string;
  hiddenPixels: number;
}

const savedScrollAnchors = new Map<string, ScrollAnchor>();

const getGroupKey = (group: MessageGroupType) =>
  `${group.blockedCount ? "blocked" : "message"}-group-${group.messages[0]?.id ?? group.createdAt.getTime()}`;
const SCROLL_BOTTOM_THRESHOLD = 48;

const subscribeAppState = (onChange: () => void) => {
  const subscription = AppState.addEventListener("change", onChange);
  return () => subscription.remove();
};

const getAppState = () => AppState.currentState;

const getDMConversationName = (channel: Channel) =>
  channel.name ||
  channel.dmRecipientsList.map((recipient) => recipient.displayName).join(", ");

const SpaceEndMessage = ({
  channel,
  canReadHistory,
  theme,
}: {
  channel: Channel | null | undefined;
  canReadHistory: boolean;
  theme: Theme;
}) => {
  const { t } = useTranslation("chat");
  const endIconSize = useScaledSquareSize(64);
  const isThread = channel?.isThread ?? false;
  const isForumPost = channel?.isForumPost ?? false;

  return (
    <Box style={styles.endMessage}>
      <Paper
        variant="elevation"
        elevation={10}
        style={[styles.endIcon, { width: endIconSize, height: endIconSize }]}
      >
        {isForumPost ? (
          <ChatTeardropTextIcon
            size={48}
            weight="fill"
            color={theme.typography.colors.primary}
          />
        ) : isThread ? (
          <ChatsCircleIcon
            size={48}
            weight="fill"
            color={theme.typography.colors.primary}
          />
        ) : channel ? (
          <ChannelInlineIcon
            channel={channel}
            size={channel.hasVisibleIcon ? 36 : 48}
            color={theme.typography.colors.primary}
          />
        ) : (
          <HashIcon size={48} color={theme.typography.colors.primary} />
        )}
      </Paper>
      <View style={styles.endTitle}>
        {isThread ? (
          <Typography level="h1" style={styles.endTitleText}>
            {channel?.name}
          </Typography>
        ) : (
          <ChannelNameInText
            name={channel?.name}
            spaceId={channel?.spaceId}
            level="h1"
            textStyle={styles.endTitleText}
            format={(name) => t("empty.channel.welcome", { channel: name })}
          />
        )}
      </View>
      {canReadHistory && isThread ? (
        <Typography textColor="secondary">
          {t(isForumPost ? "forum.topic.start" : "empty.thread.start")}
        </Typography>
      ) : canReadHistory ? (
        <ChannelNameInText
          name={channel?.name}
          spaceId={channel?.spaceId}
          textColor="secondary"
          format={(name) => t("empty.channel.start", { channel: name })}
        />
      ) : (
        <Typography textColor="secondary">
          {t("empty.channel.noHistory")}
        </Typography>
      )}
    </Box>
  );
};

const DMEndMessage = ({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("chat");
  const isGroupDM = channel.type === ChannelType.GroupDM;
  const conversationName = getDMConversationName(channel);

  return (
    <Box style={styles.endMessage}>
      <DMChannelIcon channel={channel} size={64} groupSize={96} />

      <Typography level="h1" weight={700} style={styles.endTitle}>
        {isGroupDM
          ? conversationName
          : t("empty.dm.firstMessage", {
              name: channel.dmRecipient?.displayName,
            })}
      </Typography>

      <Typography textColor="secondary">
        {t("empty.dm.beginning", { conversation: conversationName })}
      </Typography>
    </Box>
  );
};

const ScrollToBottomFab = ({
  visible,
  onPress,
}: {
  visible: boolean;
  onPress: () => void;
}) => {
  const { t } = useTranslation("chat");

  if (!visible) return null;

  return (
    <Box
      style={{
        position: "absolute",
        right: 12,
        bottom: 12,
        zIndex: 2,
      }}
    >
      <IconButton
        padding={10}
        variant="soft"
        onPress={onPress}
        accessibilityLabel={t("message.scrollToLatestA11y")}
      >
        <ArrowDownIcon size={20} weight="bold" />
      </IconButton>
    </Box>
  );
};

export const MessageList = observer(({ channel }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const listRef = useRef<FlashListRef<MessageGroupType>>(null);
  const isAtBottomRef = useRef(true);
  const lastAnchorRef = useRef<ScrollAnchor | null>(null);
  const pendingRestoreRef = useRef<ScrollAnchor | null>(null);

  const logger = new Logger({
    tag: "MessageList",
  });

  const isDM =
    channel?.type === ChannelType.DM || channel?.type === ChannelType.GroupDM;

  const isScreenFocused = useIsFocused();
  const appState = useSyncExternalStore(
    subscribeAppState,
    getAppState,
    getAppState,
  );
  const isAppActive = appState !== "background" && appState !== "inactive";
  const chatPanels = useChatPanels();
  const isChatPanelShown =
    !chatPanels || app.chatPanels[isDM ? "@me" : "spaces"] === "chat";
  const isChatVisible = isScreenFocused && isAppActive && isChatPanelShown;

  const canReadHistory = isDM
    ? true
    : (channel?.space?.members.me?.hasPermission(
        "ReadMessageHistory",
        channel,
      ) ?? false);

  const messages = channel?.messages;
  const hasNewer = !!messages?.hasNewer;
  const rawGroups = messages?.groups;

  const messageGroups = useMemo(() => {
    if (!rawGroups) return undefined;

    if (isDM || canReadHistory) return rawGroups;

    const getLastMessageId = () => {
      if (!rawGroups || rawGroups.length === 0) return undefined;
      const lastGroup = rawGroups[rawGroups.length - 1];
      if (!lastGroup.messages || lastGroup.messages.length === 0)
        return undefined;
      return lastGroup.messages[lastGroup.messages.length - 1]?.id;
    };

    const lastId = getLastMessageId();
    if (!lastId) return rawGroups;

    return rawGroups
      .map((group) => ({
        ...group,
        messages: group.messages.filter((message) => message.id !== lastId),
      }))
      .filter((group) => (group.messages?.length ?? 0) > 0);
  }, [rawGroups, isDM, canReadHistory]);

  const latestMessageId = useMemo(() => {
    if (!messageGroups?.length) return undefined;
    const newestGroup = messageGroups[0];
    return newestGroup.messages[0]?.id;
  }, [messageGroups]);

  const latestIsSending = useMemo(() => {
    const newestMessage = messageGroups?.[0]?.messages[0];
    return !!newestMessage && "status" in newestMessage;
  }, [messageGroups]);

  const listData = useMemo(
    () => (messageGroups ? [...messageGroups].reverse() : []),
    [messageGroups],
  );

  const ackLatest = useCallback(() => {
    if (!channel?.id) return;
    if (!isChatVisible) return;
    if (!isAtBottomRef.current || channel.messages.hasNewer) return;

    const lastMessage = channel.lastMessage;
    if (!lastMessage || "status" in lastMessage) return;

    const readState = app.readStates.get(channel.id);
    if (readState?.isReadUpTo(lastMessage.id)) return;

    void app.readStates.ack(channel.id, lastMessage.id);
  }, [app.readStates, channel?.id, channel?.lastMessage?.id, isChatVisible]);

  useEffect(() => {
    if (!channel?.id) return;
    ackLatest();
  }, [channel?.id, channel?.messages.groups, ackLatest]);

  const canLoadHistory = !!channel?.id && (isDM || canReadHistory);
  const hasLoaded = !!messages?.hasLoaded;
  const isLoading = canLoadHistory && !hasLoaded;
  const hasOlder = !!messages?.hasOlder;
  const isLoadingOlder = !!messages?.isLoadingOlder;

  useEffect(() => {
    if (!canLoadHistory || !messages || messages.hasLoaded) return;
    messages.loadInitial().catch((error) => {
      logger.error("Error loading messages", error);
    });
  }, [canLoadHistory, messages, messages?.generation, hasLoaded]);

  useEffect(() => {
    if (!channel) return;
    return () => {
      const anchor = lastAnchorRef.current;
      lastAnchorRef.current = null;
      savedScrollAnchors.delete(channel.id);

      if (!anchor || (isAtBottomRef.current && !channel.messages.hasNewer)) {
        channel.messages.prune(RETAINED_MESSAGE_COUNT);
        return;
      }

      savedScrollAnchors.set(channel.id, anchor);
      if (savedScrollAnchors.size <= MAX_SAVED_SCROLL_ANCHORS) return;

      const oldestChannelId = savedScrollAnchors.keys().next().value;
      if (!oldestChannelId) return;
      savedScrollAnchors.delete(oldestChannelId);
      app.channels.get(oldestChannelId)?.messages.prune(RETAINED_MESSAGE_COUNT);
    };
  }, [app, channel]);

  const scrollRafRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (scrollRafRef.current != null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    },
    [],
  );

  const scrollToBottom = useCallback((animated = true) => {
    listRef.current?.scrollToEnd({ animated });
    isAtBottomRef.current = true;
    setChatAtBottom(true);
  }, []);

  const scheduleScrollToBottom = useCallback(
    (animated = true) => {
      if (scrollRafRef.current != null) return;
      scrollRafRef.current = requestAnimationFrame(() => {
        scrollRafRef.current = null;
        scrollToBottom(animated);
      });
    },
    [scrollToBottom],
  );

  const highlightClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToMessage = useCallback(
    async (messageId: string) => {
      if (!channel?.id) return false;

      const findGroupIndexIn = (groups: MessageGroupType[]) =>
        groups.findIndex((group) =>
          group.messages.some((message) => message.id === messageId),
        );

      const found = await channel.messages.jumpTo(messageId);
      if (!found) return false;
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      const index = findGroupIndexIn([...channel.messages.groups].reverse());

      if (index < 0) return false;

      const scroll = () => {
        try {
          listRef.current?.scrollToIndex({
            index,
            animated: true,
            viewPosition: 0.5,
          });
        } catch {
          listRef.current?.scrollToEnd({ animated: true });
        }
      };

      scroll();
      requestAnimationFrame(scroll);
      if (highlightClearRef.current) clearTimeout(highlightClearRef.current);
      app.setHighlightedMessageId(messageId);
      highlightClearRef.current = setTimeout(() => {
        highlightClearRef.current = null;
        app.setHighlightedMessageId(null);
      }, 2000);
      return true;
    },
    [app, channel],
  );

  useEffect(() => {
    return () => {
      if (highlightClearRef.current) clearTimeout(highlightClearRef.current);
    };
  }, []);

  useEffect(() => {
    const request = app.jumpToMessage;
    if (!request || request.channelId !== channel?.id) return;

    app.clearJumpToMessage();
    void scrollToMessage(request.messageId)
      .catch(() => false)
      .then((found) => {
        if (!found) app.toasts.error(t("message.jumpFailed"));
      });
  }, [app, app.jumpToMessage, channel?.id, scrollToMessage, t]);

  useEffect(() => {
    const anchor = channel ? savedScrollAnchors.get(channel.id) : undefined;
    pendingRestoreRef.current = anchor ?? null;
    lastAnchorRef.current = anchor ?? null;
    if (anchor) {
      isAtBottomRef.current = false;
      return;
    }
    isAtBottomRef.current = true;
    scheduleScrollToBottom(false);
  }, [channel?.id, scheduleScrollToBottom]);

  useEffect(() => {
    const anchor = pendingRestoreRef.current;
    if (!anchor || !hasLoaded) return;

    const index = listData.findIndex(
      (group) => getGroupKey(group) === anchor.groupKey,
    );
    pendingRestoreRef.current = null;

    if (index < 0) {
      isAtBottomRef.current = true;
      scheduleScrollToBottom(false);
      return;
    }

    const restore = () =>
      listRef.current?.scrollToIndex({
        index,
        viewOffset: anchor.hiddenPixels,
        animated: false,
      });
    requestAnimationFrame(() => {
      restore();
      requestAnimationFrame(restore);
    });
  }, [hasLoaded, listData, scheduleScrollToBottom]);

  useEffect(() => {
    if (!latestMessageId || hasNewer) return;
    if (!isAtBottomRef.current && !latestIsSending) return;
    scheduleScrollToBottom(true);
  }, [latestMessageId, latestIsSending, hasNewer, scheduleScrollToBottom]);

  const fetchOlder = useCallback(() => {
    if (!messages?.hasLoaded || !messages.hasOlder) return;
    messages.loadOlder().catch((error) => {
      logger.error("Error loading older messages", error);
    });
  }, [messages]);

  const fetchNewer = useCallback(() => {
    if (!messages?.hasNewer) return;
    messages.loadNewer().catch((error) => {
      logger.error("Error loading newer messages", error);
    });
  }, [messages]);

  const jumpToPresent = useCallback(() => {
    messages?.jumpToPresent();
    isAtBottomRef.current = true;
    scheduleScrollToBottom(false);
  }, [messages, scheduleScrollToBottom]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } =
        event.nativeEvent;
      const distanceFromBottom =
        contentSize.height - contentOffset.y - layoutMeasurement.height;
      const atBottom = distanceFromBottom <= SCROLL_BOTTOM_THRESHOLD;
      isAtBottomRef.current = atBottom;
      setChatAtBottom(atBottom);
      notifyGifViewportChanged();

      const list = listRef.current;
      const firstIndex = list?.getFirstVisibleIndex() ?? -1;
      const firstGroup = firstIndex >= 0 ? listData[firstIndex] : undefined;
      const layout = firstGroup ? list?.getLayout(firstIndex) : undefined;
      if (!list || !firstGroup || !layout) return;

      lastAnchorRef.current = {
        groupKey: getGroupKey(firstGroup),
        hiddenPixels:
          list.getAbsoluteLastScrollOffset() -
          list.getFirstItemOffset() -
          layout.y,
      };
    },
    [listData],
  );

  const renderGroup = useCallback(
    ({ item: group }: { item: MessageGroupType }) => (
      <MessageGroup
        key={`messageGroup-${group.messages[group.messages.length - 1].id}`}
        group={group}
        highlightedMessageId={app.highlightedMessageId}
      />
    ),
    [app.highlightedMessageId],
  );

  const keyExtractor = useCallback(getGroupKey, []);

  const listHeader = useMemo(() => {
    if (!channel) return null;

    if (isLoading)
      return <MessageListSkeleton label={t("loading")} count={8} />;

    return (
      <Box>
        {hasLoaded &&
          !hasOlder &&
          (isDM ? (
            <DMEndMessage channel={channel} />
          ) : (
            <SpaceEndMessage
              channel={channel}
              canReadHistory={canReadHistory}
              theme={theme}
            />
          ))}
        {isLoadingOlder && (
          <MessageListSkeleton label={t("loading")} count={3} />
        )}
      </Box>
    );
  }, [
    channel,
    isDM,
    canReadHistory,
    theme,
    hasLoaded,
    hasOlder,
    isLoadingOlder,
    isLoading,
    t,
  ]);

  return (
    <Box
      style={{
        flex: 1,
        minHeight: 0,
      }}
    >
      <GifViewportContext.Provider value>
        <FlashList
          ref={listRef}
          key={`${channel?.id}-${messages?.viewVersion ?? 0}`}
          data={listData}
          renderItem={renderGroup}
          keyExtractor={keyExtractor}
          extraData={app.highlightedMessageId}
          initialScrollIndex={
            listData.length > 0 ? listData.length - 1 : undefined
          }
          drawDistance={CHAT_DRAW_DISTANCE}
          onContentSizeChange={() => {
            notifyGifViewportChanged();
            if (!isAtBottomRef.current || hasNewer) return;
            scheduleScrollToBottom(isSendFlightActive());
          }}
          onStartReached={fetchOlder}
          onEndReached={fetchNewer}
          onEndReachedThreshold={0.2}
          onStartReachedThreshold={0.2}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          renderScrollComponent={ChatListScrollView}
          ListHeaderComponent={listHeader}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "flex-end",
            paddingHorizontal: 8,
            paddingTop: 8,
            paddingBottom: 8,
          }}
          style={{ flex: 1 }}
        />
      </GifViewportContext.Provider>

      <ScrollToBottomFab visible={hasNewer} onPress={jumpToPresent} />
    </Box>
  );
});

const styles = StyleSheet.create({
  endMessage: {
    flexDirection: "column",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 16,
    paddingBottom: 16,
  },
  endIcon: {
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0,
    elevation: 0,
  },
  endTitle: {
    marginVertical: 8,
  },
  endTitleText: {
    fontWeight: "700",
  },
});
