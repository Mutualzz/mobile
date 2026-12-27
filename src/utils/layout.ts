import { useAppStore } from "@hooks/useStores";
import type { VoiceConnectionStatus } from "@stores/Voice.store";
import type { EdgeInsets } from "react-native-safe-area-context";
import { useSegments } from "expo-router";
import { useState } from "react";

export const FLOATING_USER_BAR_MODE_SWITCHER_HEIGHT = 36;
export const FLOATING_USER_BAR_HEIGHT = 72;
export const FLOATING_USER_BAR_CHROME_HEIGHT =
  FLOATING_USER_BAR_HEIGHT + FLOATING_USER_BAR_MODE_SWITCHER_HEIGHT;
export const FLOATING_USER_BAR_VOICE_PILL_HEIGHT = 98;
export const TAB_BAR_VERTICAL_GAP = 12;

export const FEED_SNAP_ACTIONS_CLEARANCE = 12;

interface VoiceUserBarState {
  channel: unknown;
  connectionStatus: VoiceConnectionStatus;
}

export function shouldShowVoiceUserBarPill(voice: VoiceUserBarState) {
  return (
    Boolean(voice.channel) ||
    voice.connectionStatus === "connecting" ||
    voice.connectionStatus === "failed"
  );
}

export function getUserBarHeight(showVoicePill = false) {
  return (
    FLOATING_USER_BAR_CHROME_HEIGHT +
    (showVoicePill ? FLOATING_USER_BAR_VOICE_PILL_HEIGHT : 0)
  );
}

export const getFloatingTabBarInset = (
  insets: EdgeInsets,
  showVoicePill = false,
) =>
  getUserBarHeight(showVoicePill) +
  Math.max(insets.bottom, 12) +
  TAB_BAR_VERTICAL_GAP;

export function useIsTabBarHidden() {
  const app = useAppStore();
  const segments: string[] = useSegments();
  const [lastHidden, setLastHidden] = useState(false);

  if (segments[0] !== "(tabs)") return lastHidden;

  const inSpaceSettings =
    segments.includes("spaces") &&
    (segments.includes("settings") ||
      segments.includes("forum") ||
      segments.includes("browse") ||
      segments.includes("thread") ||
      segments.includes("guide"));

  const inSpaceChannel =
    segments.includes("spaces") && app.chatPanels.spaces !== "channels";

  const inDMChannel =
    segments.includes("@me") && app.chatPanels["@me"] !== "channels";

  const hidden = inSpaceChannel || inDMChannel || inSpaceSettings;
  if (hidden !== lastHidden) setLastHidden(hidden);
  return hidden;
}
