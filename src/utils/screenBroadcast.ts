import {
  addScreenBroadcastListener,
  isScreenBroadcastAvailable,
  requestScreenBroadcastStop,
  showScreenBroadcastPicker,
} from "voice-live-activity";
import { Platform } from "react-native";

const BROADCAST_START_TIMEOUT_MS = 90_000;

export const canPublishScreenShare = () =>
  Platform.OS === "android" ||
  (Platform.OS === "ios" && isScreenBroadcastAvailable());

export const stopScreenBroadcast = () => {
  if (Platform.OS === "ios") requestScreenBroadcastStop();
};

export const onScreenBroadcastStopped = (listener: () => void) =>
  addScreenBroadcastListener((state) => {
    if (state === "stopped") listener();
  });

export const waitForScreenBroadcastStart = (signal: AbortSignal) =>
  new Promise<boolean>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const subscription = addScreenBroadcastListener((state) =>
      finish(state === "started"),
    );
    const onAbort = () => finish(false);

    function finish(started: boolean) {
      if (settled) return;
      settled = true;
      subscription.remove();
      if (timer) clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(started);
    }

    if (signal.aborted) {
      finish(false);
      return;
    }
    signal.addEventListener("abort", onAbort);
    timer = setTimeout(() => finish(false), BROADCAST_START_TIMEOUT_MS);
    if (!showScreenBroadcastPicker()) finish(false);
  });
