import { useAppStore } from "@hooks/useStores";
import { useSheetPage, useSheetPageScope } from "@hooks/useSheet";
import { prepareSpaceHubNavigation } from "@mutualzz/client";
import type { Snowflake } from "@mutualzz/types";
import type { BotInviteSearch } from "@utils/botInvite";
import { type Href, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

export function useLinkNavigation() {
  const app = useAppStore();
  const router = useRouter();
  const sheetScope = useSheetPageScope();
  const { closeAll } = useSheetPage();
  const { t } = useTranslation("chat");

  const leaveSheet = async () => {
    if (sheetScope) await closeAll();
  };

  const goTo = async (href: Href) => {
    await leaveSheet();
    router.navigate(href);
  };

  const openChannelMessage = async (
    channelId: Snowflake,
    messageId?: Snowflake,
    canReopenDM = false,
  ) => {
    let channel = app.channels.get(channelId);
    if (!channel && !canReopenDM) return;

    await leaveSheet();

    if (!channel) {
      channel = await app.channels.reopenDM(channelId).catch(() => undefined);
      if (!channel) {
        app.toasts.error(t("message.jumpFailed"));
        return;
      }
    }

    if (channel.space) {
      app.channels.setActive(channel.id);
      app.setChatPanel("spaces", "chat");
      router.dismissTo(`/spaces/channel/${channel.id}`);
    } else {
      app.setChatPanel("@me", "chat");
      router.dismissTo(`/@me/${channel.id}`);
    }

    if (messageId) app.requestJumpToMessage(channel.id, messageId);
  };

  const openSpace = async (spaceId: Snowflake) => {
    await leaveSheet();
    prepareSpaceHubNavigation(app, spaceId);
    app.channels.setPreferredActive();
    router.navigate(`/spaces/${spaceId}`);
  };

  const openPost = (postId: Snowflake) =>
    goTo(`/(tabs)/feed/posts/${postId}` as Href);

  const openProfile = (username: string, spaceId?: Snowflake) =>
    goTo({
      pathname: "/users/[username]",
      params: {
        username: username.toLowerCase(),
        ...(spaceId ? { spaceId } : {}),
      },
    });

  const openChangelog = (changelogId: Snowflake) =>
    goTo({
      pathname: "/settings/whats-new/[changelogId]",
      params: { changelogId },
    });

  const openBotInvite = (search: BotInviteSearch) =>
    goTo({ pathname: "/oauth2/authorize", params: search } as Href);

  return {
    openChannelMessage,
    openSpace,
    openPost,
    openProfile,
    openChangelog,
    openBotInvite,
  };
}
