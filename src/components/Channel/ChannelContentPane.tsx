import { ChatComposerPane } from "@components/Message/ChatComposerPane";
import { ForumChannelView } from "@components/Forum/ForumChannelView";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { useVoiceSheet } from "@components/Voice/VoiceSheetPage";
import {
  ChatHeader,
  ChatHeaderAction,
  ChatHeaderChannelIcon,
} from "@components/Chat/ChatHeader";
import { useChannelPinsSheet } from "@components/Channel/ChannelPinsPage";
import { useChannelSearchSheet } from "@components/Channel/ChannelSearchPage";
import { ChannelName } from "@components/Channel/ChannelName";
import { useThreadActions } from "@components/Thread/ThreadActionsPage";
import { useThreadsSheet } from "@components/Thread/ThreadsPage";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { NsfwLockedNotice } from "@components/NsfwLockedNotice";
import { Screen } from "@components/Screen/Screen";
import { useChatPanels } from "@contexts/ChatPanels.context";
import {
  ChatsCircleIcon,
  DotsThreeIcon,
  HashIcon,
  MagnifyingGlassIcon,
  PushPinIcon,
  SpeakerHighIcon,
  UsersIcon,
} from "phosphor-react-native";
import { useScreenComposer } from "@hooks/useScreenComposer";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { threadLabelKey } from "@utils/threads";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable } from "react-native";

const EmptyChannelState = () => {
  const { theme } = useTheme();
  const { t } = useTranslation("chat");

  return (
    <Screen style={{ flexDirection: "column" }}>
      <Box
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          padding: 24,
        }}
      >
        <HashIcon size={40} color={theme.typography.colors.muted} />
        <Typography textColor="muted" style={{ textAlign: "center" }}>
          {t("selectChannel")}
        </Typography>
      </Box>
    </Screen>
  );
};

export const ChannelContentPane = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const composerActive = useScreenComposer();
  const chatPanels = useChatPanels();
  const openSearch = useChannelSearchSheet();
  const openPins = useChannelPinsSheet();
  const openVoiceSheet = useVoiceSheet();
  const openThreads = useThreadsSheet();
  const openThreadActions = useThreadActions();
  const { navigate } = useAppNavigation();
  const channel = app.channels.active;
  const [forumSearchOpen, setForumSearchOpen] = useState(false);

  const spacesPanel = app.chatPanels.spaces;

  useEffect(() => {
    if (spacesPanel !== "chat") Keyboard.dismiss();
  }, [spacesPanel]);

  useEffect(() => {
    setForumSearchOpen(false);
    return () => {
      Keyboard.dismiss();
    };
  }, [channel?.id]);

  if (!channel?.spaceId) return <EmptyChannelState />;

  const spaceLocked = channel.space?.isNsfwLocked ?? false;
  const locked = spaceLocked || channel.isNsfwLocked;

  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const isVoice = channel.type === ChannelType.Voice;
  const threadParent = channel.isThread ? channel.parent : null;
  const isForum = channel.isForum;
  const showMembers =
    channel.type === ChannelType.Text ||
    isForum ||
    threadParent?.type === ChannelType.Text ||
    !!threadParent?.isForum;

  return (
    <Screen
      surfaceRole={hasWallpaper ? "content" : undefined}
      elevation={hasWallpaper ? 0 : undefined}
      style={{
        flex: 1,
        flexDirection: "column",
        borderTopWidth: 0,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
      }}
    >
      <ChatHeader
        icon={<ChatHeaderChannelIcon channel={channel} />}
        title={
          <MarkdownRenderer
            role="label"
            level="label-sm"
            textStyle={{ fontWeight: "700" }}
            value={channel.name ?? ""}
            spaceId={channel.spaceId}
          />
        }
        subtitle={
          threadParent ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => navigate(`/spaces/channel/${threadParent.id}`)}
            >
              <ChannelName
                hash
                name={threadParent.name}
                spaceId={channel.spaceId}
                level="body-xs"
                textColor="muted"
              />
            </Pressable>
          ) : channel.topic ? (
            <MarkdownRenderer
              role="channel"
              level="body-xs"
              textColor="muted"
              value={channel.topic}
              spaceId={channel.spaceId}
            />
          ) : null
        }
        actions={
          locked ? null : isVoice ? (
            <ChatHeaderAction
              label={t("voice.title")}
              onPress={() => openVoiceSheet(channel.id)}
              icon={<SpeakerHighIcon weight="fill" />}
            />
          ) : (
            <>
              {isForum ? (
                <ChatHeaderAction
                  label={t("header.search")}
                  aria-expanded={forumSearchOpen}
                  onPress={() => setForumSearchOpen((open) => !open)}
                  icon={<MagnifyingGlassIcon weight="bold" />}
                />
              ) : (
                <ChatHeaderAction
                  label={t("header.search")}
                  onPress={() => openSearch(channel)}
                  icon={<MagnifyingGlassIcon weight="bold" />}
                />
              )}
              {!isForum && (
                <ChatHeaderAction
                  label={t("header.pins")}
                  onPress={() => openPins(channel)}
                  icon={<PushPinIcon weight="fill" />}
                />
              )}
              {channel.type === ChannelType.Text && (
                <ChatHeaderAction
                  label={t("threads.title")}
                  onPress={() => openThreads(channel)}
                  icon={<ChatsCircleIcon weight="fill" />}
                />
              )}
              {showMembers && (
                <ChatHeaderAction
                  ref={chatPanels?.registerMembersButton}
                  label={t("header.memberList.show")}
                  aria-expanded={spacesPanel === "members"}
                  onPress={() => app.setChatPanel("spaces", "members")}
                  icon={<UsersIcon weight="fill" />}
                />
              )}
              {channel.isThread && (
                <ChatHeaderAction
                  label={t(threadLabelKey(channel, "settings"))}
                  onPress={() => openThreadActions(channel)}
                  icon={<DotsThreeIcon weight="bold" />}
                />
              )}
            </>
          )
        }
      />
      {locked ? (
        <NsfwLockedNotice kind={spaceLocked ? "space" : "channel"} />
      ) : isForum ? (
        <ForumChannelView
          channel={channel}
          searchOpen={forumSearchOpen}
          onCloseSearch={() => setForumSearchOpen(false)}
        />
      ) : (
        <ChatComposerPane channel={channel} composerActive={composerActive} />
      )}
    </Screen>
  );
});
