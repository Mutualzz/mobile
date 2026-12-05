import { ChannelType } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import type { TFunction } from "i18next";

export function dmChannelTitle(
  channel: Channel,
  tChat: TFunction<"chat">,
  tCommon: TFunction<"common">,
) {
  if (channel.type === ChannelType.DM)
    return channel.dmRecipient?.displayName ?? tChat("deletedUser");

  if (channel.name) return channel.name;

  const names = channel.dmRecipientsList
    .map((user) => user.displayName)
    .filter(Boolean);

  if (!names.length) return tCommon("notifications.groupDmChannel");
  if (names.length <= 2) return names.join(", ");
  return `${names.slice(0, 2).join(", ")}, +${names.length - 2}`;
}
