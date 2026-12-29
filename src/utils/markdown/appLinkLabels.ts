import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { spaceEventsQueryKey } from "@components/SpaceEvents/spaceEvents.utils";
import { botInstallQueryKey } from "@hooks/useBotInstall";
import type {
  APIApplicationInstall,
  APISpaceEventForUser,
} from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import { parseAppUrl, type ParsedAppUrl } from "@utils/appUrl";
import i18n from "../../i18n";

const resolveChannelName = (
  app: AppStore,
  channelId: string,
  hasMessage: boolean,
  isDM: boolean,
) => {
  const channel = app.channels.get(channelId);
  const isDMMessage =
    hasMessage && !!channel && (channel.isDM || channel.isGroupDM);
  const canView =
    isDMMessage ||
    (!!channel?.canRedirect &&
      (channel.space?.members.me?.canViewChannel(channel) ?? false));

  if (canView && channel) {
    const name = markdownToPlainText(channel.searchableName ?? channel.name);
    return channel.space ? `#${name}` : name;
  }

  return isDM
    ? i18n.t("common:notifications.directMessage")
    : i18n.t("chat:mentions.channelNoAccess");
};

export const resolveAppLinkLabel = (app: AppStore, link: ParsedAppUrl) => {
  switch (link.type) {
    case "channel": {
      const name = resolveChannelName(
        app,
        link.channelId,
        !!link.messageId,
        link.isDM,
      );
      return link.messageId
        ? i18n.t("chat:mentions.messageLink", { name })
        : name;
    }
    case "space":
      return (
        app.spaces.get(link.spaceId)?.name ??
        i18n.t("chat:mentions.channelNoAccess")
      );
    case "post": {
      const author = app.linkResolver.getPostAuthor(link.postId);
      if (!author) app.linkResolver.requestPost(link.postId);
      return author
        ? i18n.t("chat:mentions.postBy", { name: author.displayName })
        : i18n.t("chat:mentions.post");
    }
    case "changelog":
      return i18n.t("chat:mentions.changelog");
    case "event": {
      const event = app.queryClient
        .getQueryData<APISpaceEventForUser[]>(spaceEventsQueryKey(link.spaceId))
        ?.find((candidate) => candidate.id === link.eventId);
      return event?.name ?? i18n.t("space:events.unknownEvent");
    }
    case "profile": {
      const user = app.users.findByUsername(link.username);
      if (!user) app.linkResolver.requestUser(link.username);
      const member =
        user && link.spaceId
          ? app.spaces.get(link.spaceId)?.members.get(user.id)
          : undefined;
      return `@${member?.displayName || user?.displayName || link.username}`;
    }
    case "botInvite": {
      const install = app.queryClient.getQueryData<APIApplicationInstall>(
        botInstallQueryKey(link.invite.applicationId),
      );
      return (
        install?.bot.globalName ??
        install?.application.name ??
        i18n.t("space:addBot.add")
      );
    }
  }
};

export const resolveRawPillLabel = (app: AppStore, raw: string) => {
  const channelId = /^<#(\d+)>$/.exec(raw)?.[1];
  if (channelId) return resolveChannelName(app, channelId, false, false);

  const link = parseAppUrl(raw);
  return link ? resolveAppLinkLabel(app, link) : null;
};
