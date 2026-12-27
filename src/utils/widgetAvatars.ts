import { ChannelType } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { downloadAsync } from "expo-file-system/legacy";
import { Platform } from "react-native";
import { getVoiceLiveActivityAppGroupPath } from "voice-live-activity";

export interface WidgetAvatar {
  fileName: string;
  url: string;
}

const downloadedFiles = new Set<string>();
const pendingFiles = new Set<string>();

export function widgetAvatarFor(channel: Channel): WidgetAvatar | null {
  if (channel.type === ChannelType.GroupDM) {
    if (!channel.icon || !channel.iconUrl) return null;
    return {
      fileName: `widget-channel-${channel.id}-${channel.icon}`,
      url: channel.iconUrl,
    };
  }

  const user = channel.dmRecipient;
  if (!user) return null;
  const version = user.avatar ?? `default-${user.defaultAvatar.type}`;
  return {
    fileName: `widget-user-${user.id}-${version}`,
    url: user.constructAvatarUrl(false),
  };
}

export async function downloadWidgetAvatar(
  avatar: WidgetAvatar,
): Promise<boolean> {
  if (Platform.OS !== "ios") return false;
  if (downloadedFiles.has(avatar.fileName)) return false;
  if (pendingFiles.has(avatar.fileName)) return false;

  const appGroupPath = getVoiceLiveActivityAppGroupPath();
  if (!appGroupPath) return false;

  pendingFiles.add(avatar.fileName);
  try {
    const result = await downloadAsync(
      avatar.url,
      `file://${appGroupPath}/${avatar.fileName}`,
    );
    if (result.status !== 200) return false;
    downloadedFiles.add(avatar.fileName);
    return true;
  } catch {
    return false;
  } finally {
    pendingFiles.delete(avatar.fileName);
  }
}
