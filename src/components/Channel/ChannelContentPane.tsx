import { ChatComposerPane } from "@components/Message/ChatComposerPane";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { useVoiceSheet } from "@components/Voice/VoiceSheetPage";
import {
  ChatHeader,
  ChatHeaderAction,
  ChatHeaderChannelIcon,
} from "@components/Chat/ChatHeader";
import { useChannelPinsSheet } from "@components/Channel/ChannelPinsPage";
import { useChannelSearchSheet } from "@components/Channel/ChannelSearchPage";
import { Screen } from "@components/Screen/Screen";
import { useChatPanels } from "@contexts/ChatPanels.context";
import {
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
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard } from "react-native";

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
  const composerVisible = useScreenComposer();
  const chatPanels = useChatPanels();
  const openSearch = useChannelSearchSheet();
  const openPins = useChannelPinsSheet();
  const openVoiceSheet = useVoiceSheet();
  const channel = app.channels.active;

  const spacesPanel = app.chatPanels.spaces;

  useEffect(() => {
    if (spacesPanel !== "chat") Keyboard.dismiss();
  }, [spacesPanel]);

  useEffect(() => {
    return () => {
      Keyboard.dismiss();
    };
  }, [channel?.id]);

  if (!channel?.spaceId) return <EmptyChannelState />;

  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const isVoice = channel.type === ChannelType.Voice;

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
          channel.topic ? (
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
          isVoice ? (
            <ChatHeaderAction
              label={t("voice.title")}
              onPress={() => openVoiceSheet(channel.id)}
              icon={<SpeakerHighIcon weight="fill" />}
            />
          ) : (
            <>
              <ChatHeaderAction
                label={t("header.search")}
                onPress={() => openSearch(channel)}
                icon={<MagnifyingGlassIcon weight="bold" />}
              />
              <ChatHeaderAction
                label={t("header.pins")}
                onPress={() => openPins(channel)}
                icon={<PushPinIcon weight="fill" />}
              />
              {channel.type === ChannelType.Text && (
                <ChatHeaderAction
                  ref={chatPanels?.registerMembersButton}
                  label={t("header.memberList.show")}
                  aria-expanded={spacesPanel === "members"}
                  onPress={() => app.setChatPanel("spaces", "members")}
                  icon={<UsersIcon weight="fill" />}
                />
              )}
            </>
          )
        }
      />
      <ChatComposerPane channel={channel} composerVisible={composerVisible} />
    </Screen>
  );
});
