import { ChatComposerPane } from "@components/Message/ChatComposerPane";
import { DMChannelHeader } from "@components/DMChannel/DMChannelHeader";
import { DMCallView } from "@components/DMChannel/DMCallView";
import { useChannelSearchSheet } from "@components/Channel/ChannelSearchPage";
import { useGroupDMAddRecipientSheet } from "@components/DMChannel/DMRecipientPages";
import { useGroupDMActions } from "@components/DMChannel/GroupDMActionsPage";
import { FriendsScreen } from "@components/Friends/FriendsScreen";
import { Screen } from "@components/Screen/Screen";
import { ChatCircleIcon } from "phosphor-react-native";
import { useScreenComposer } from "@hooks/useScreenComposer";
import { useAppStore } from "@hooks/useStores";
import { useUserActions } from "@hooks/useUserActions";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard } from "react-native";
import { useMePathname } from "@hooks/useMePathname";

const EmptyDMState = () => {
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
        <ChatCircleIcon size={40} color={theme.typography.colors.muted} />
        <Typography textColor="muted" style={{ textAlign: "center" }}>
          {t("selectConversation")}
        </Typography>
      </Box>
    </Screen>
  );
};

export const DMContentPane = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const composerVisible = useScreenComposer();
  const openAddRecipient = useGroupDMAddRecipientSheet();
  const openGroupActions = useGroupDMActions();
  const { open: openUserActions } = useUserActions();
  const openSearch = useChannelSearchSheet();
  const channel = app.channels.active;
  const pathname = useMePathname();

  const directMessagesPanel = app.chatPanels["@me"];

  useEffect(() => {
    if (directMessagesPanel !== "chat") Keyboard.dismiss();
  }, [directMessagesPanel]);

  useEffect(() => {
    return () => {
      Keyboard.dismiss();
    };
  }, [channel?.id]);

  if (pathname === "/@me/friends") return <FriendsScreen />;
  if (!channel || channel.spaceId) return <EmptyDMState />;

  const dmRecipient = channel.dmRecipient;
  const hasWallpaper = Boolean(theme.backgroundImageUrl);

  return (
    <Screen
      surfaceRole={hasWallpaper ? "content" : undefined}
      elevation={hasWallpaper ? 0 : undefined}
      style={{ flex: 1, flexDirection: "column", borderWidth: 0 }}
    >
      <DMChannelHeader
        channel={channel}
        onOpenSearch={() => openSearch(channel)}
        onOpenAddRecipient={
          channel.isGroupDM ? () => openAddRecipient(channel) : undefined
        }
        onOpenManage={
          channel.isGroupDM ? () => openGroupActions(channel) : undefined
        }
        onOpenUserMenu={
          !channel.isGroupDM && dmRecipient
            ? () => openUserActions({ user: dmRecipient, insideDMs: true })
            : undefined
        }
      />
      <DMCallView channel={channel} />
      <ChatComposerPane channel={channel} composerVisible={composerVisible} />
    </Screen>
  );
});
