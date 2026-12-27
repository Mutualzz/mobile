import { Linking, Platform } from "react-native";
import type { AppStore } from "@stores/App.store";
import { addWidgetActionListener, noopSubscription } from "voice-live-activity";

export function bindWidgetActionHandlers(app: AppStore) {
  if (Platform.OS !== "ios") {
    return noopSubscription;
  }

  try {
    return addWidgetActionListener((action) => {
      if (typeof action !== "string" || action.length === 0) return;

      if (action === "openTopUnread") {
        const channels = app.channels?.all;
        if (!Array.isArray(channels)) return;
        const snapshotChannel = channels.find((channel) => {
          const readState = app.readStates.get(channel.id);
          return (
            readState?.isUnread === true || (readState?.mentionCount ?? 0) > 0
          );
        });
        if (!snapshotChannel) return;
        void Linking.openURL(
          `com.mutualzz.app:///widget?channelId=${snapshotChannel.id}`,
        );
      }
    });
  } catch {
    return noopSubscription;
  }
}
