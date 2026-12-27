import { ChannelType } from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";
import i18n from "../i18n";
import { plainMessagePreview } from "@utils/plainMessagePreview";
import { getVoiceLiveActivityThemeColors } from "@utils/voiceLiveActivityTheme";
import { downloadWidgetAvatar, widgetAvatarFor } from "@utils/widgetAvatars";
import * as VoiceLiveActivity from "voice-live-activity";

const WIDGET_DM_LIMIT = 30;
const WIDGET_SPACE_LIMIT = 100;
const PREVIEW_MAX_LENGTH = 120;

export interface WidgetSnapshotPayload {
  spaces: {
    id: string;
    name: string;
  }[];
  dms: {
    id: string;
    name: string;
    unread: boolean;
    mentionCount: number;
    deepLink: string;
    isGroup: boolean;
    avatarFile: string;
    lastMessageId: string;
    lastMessage: string;
  }[];
  theme: {
    accentColor: string;
    textColor: string;
    mutedTextColor: string;
    dangerColor: string;
    backgroundColor: string;
  };
}

function channelTitle(app: AppStore, channelId: string): string {
  const channel = app.channels.get(channelId);
  if (!channel) return "Channel";

  if (channel.type === ChannelType.DM) {
    return channel.dmRecipient?.displayName ?? "Direct Message";
  }

  if (channel.type === ChannelType.GroupDM) {
    if (channel.name?.trim()) return channel.name.trim();
    const names = channel.dmRecipientsList
      .map((user) => user.displayName)
      .filter(Boolean);
    if (!names.length) return "Group DM";
    if (names.length <= 2) return names.join(", ");
    return `${names.slice(0, 2).join(", ")}, +${names.length - 2}`;
  }

  return "Channel";
}

function lastMessagePreview(app: AppStore, channel: Channel): string {
  const message = channel.lastMessage;
  if (!message) return "";

  const preview =
    plainMessagePreview(message.content ?? "", app, i18n.t, i18n.language)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, PREVIEW_MAX_LENGTH) ||
    i18n.t("notifications.sentAttachment", { ns: "common" });

  if (message.author?.id === app.account?.id) {
    return `${i18n.t("you", { ns: "chat" })}: ${preview}`;
  }
  if (channel.type === ChannelType.GroupDM && message.author) {
    return `${message.author.displayName}: ${preview}`;
  }
  return preview;
}

const widgetChannelLink = (channelId: string) =>
  `com.mutualzz.app:///widget?channelId=${channelId}`;

export function buildWidgetSnapshot(app: AppStore): WidgetSnapshotPayload {
  const spaces = app.spaces.all
    .slice(0, WIDGET_SPACE_LIMIT)
    .map((space) => ({ id: space.id, name: space.name }));

  const dms = app.channels.dms.slice(0, WIDGET_DM_LIMIT).map((channel) => {
    const readState = app.readStates.get(channel.id);
    const mentions = readState?.mentionCount ?? 0;
    return {
      id: channel.id,
      name: channelTitle(app, channel.id),
      unread: readState?.isUnread === true || mentions > 0,
      mentionCount: mentions,
      deepLink: widgetChannelLink(channel.id),
      isGroup: channel.type === ChannelType.GroupDM,
      avatarFile: widgetAvatarFor(channel)?.fileName ?? "",
      lastMessageId: channel.lastMessageId ?? "",
      lastMessage: lastMessagePreview(app, channel),
    };
  });

  return {
    spaces,
    dms,
    theme: getVoiceLiveActivityThemeColors(app),
  };
}

export function inboxWidgetKey(app: AppStore): string {
  const unreadKeys: string[] = [];
  for (const channel of app.channels.all) {
    const readState = app.readStates.get(channel.id);
    const isDirect =
      channel.type === ChannelType.DM || channel.type === ChannelType.GroupDM;
    const mentions = readState?.mentionCount ?? 0;
    if (mentions > 0 || (isDirect && (!readState || readState.isUnread)))
      unreadKeys.push(
        `${channel.id}:${mentions}:${isDirect ? channel.lastMessageId : ""}:${readState?.isNotificationMuted}`,
      );
  }
  return unreadKeys.join(",");
}

export function spaceWidgetKey(app: AppStore): string {
  const spaceKeys = app.spaces.all.map((space) => {
    let unreadCount = 0;
    let mentionCount = 0;
    for (const channel of space.channels) {
      const readState = app.readStates.get(channel.id);
      if (readState?.isUnread) unreadCount += 1;
      mentionCount += readState?.mentionCount ?? 0;
    }
    return [
      space.id,
      space.name,
      space.icon,
      space.banner,
      space.bannerColor,
      unreadCount,
      mentionCount,
    ].join(":");
  });
  const voiceKeys = app.voiceStates.all
    .filter((state) => state.spaceId && state.channelId)
    .map((state) => `${state.channelId}:${state.userId}`)
    .sort();
  return [...spaceKeys, ...voiceKeys].join(",");
}

export function writeWidgetSnapshot(snapshotJson: string) {
  VoiceLiveActivity.writeNativeWidgetSnapshot(snapshotJson);
  VoiceLiveActivity.reloadNativeWidgets();
}

export function publishWidgetSnapshot(app: AppStore) {
  try {
    writeWidgetSnapshot(JSON.stringify(buildWidgetSnapshot(app)));
  } catch {
    return;
  }
}

export async function syncWidgetAvatars(app: AppStore) {
  const downloads = await Promise.all(
    app.channels.dms.slice(0, WIDGET_DM_LIMIT).map((channel) => {
      const avatar = widgetAvatarFor(channel);
      return avatar ? downloadWidgetAvatar(avatar) : false;
    }),
  );
  if (downloads.some(Boolean)) VoiceLiveActivity.reloadNativeWidgets();
}
