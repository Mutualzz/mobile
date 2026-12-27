import {
  addScreenBroadcastListener,
  isScreenBroadcastAvailable,
  requestScreenBroadcastStop,
  showScreenBroadcastPicker,
} from "voice-live-activity";
import { AppState, Platform } from "react-native";

const BROADCAST_START_TIMEOUT_MS = 90_000;
const APP_ACTIVE_TIMEOUT_MS = 10_000;
const PICKER_CLOSED_GRACE_MS = 1_000;

export type ScreenBroadcastStart = "started" | "dismissed" | "failed";

export const waitUntilAppActive = () =>
  new Promise<boolean>((resolve) => {
    if (AppState.currentState === "active") {
      resolve(true);
      return;
    }
    const finish = (isActive: boolean) => {
      clearTimeout(timer);
      subscription.remove();
      resolve(isActive);
    };
    const timer = setTimeout(() => finish(false), APP_ACTIVE_TIMEOUT_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") finish(true);
    });
  });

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

export const onScreenBroadcastStarted = (listener: () => void) =>
  addScreenBroadcastListener((state) => {
    if (state === "started") listener();
  });

export const waitForScreenBroadcastStart = (signal: AbortSignal) =>
  new Promise<ScreenBroadcastStart>((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let closedTimer: ReturnType<typeof setTimeout> | null = null;
    let pickerShown = false;

    const subscription = addScreenBroadcastListener((state) =>
      finish(state === "started" ? "started" : "failed"),
    );
    const appStateSubscription = AppState.addEventListener(
      "change",
      (state) => {
        if (closedTimer) clearTimeout(closedTimer);
        closedTimer = null;
        if (state !== "active") {
          pickerShown = true;
          return;
        }
        if (!pickerShown) return;
        closedTimer = setTimeout(
          () => finish("dismissed"),
          PICKER_CLOSED_GRACE_MS,
        );
      },
    );
    const onAbort = () => finish("failed");

    function finish(result: ScreenBroadcastStart) {
      if (settled) return;
      settled = true;
      subscription.remove();
      appStateSubscription.remove();
      if (timer) clearTimeout(timer);
      if (closedTimer) clearTimeout(closedTimer);
      signal.removeEventListener("abort", onAbort);
      resolve(result);
    }

    if (signal.aborted) {
      finish("failed");
      return;
    }
    signal.addEventListener("abort", onAbort);
    timer = setTimeout(() => finish("failed"), BROADCAST_START_TIMEOUT_MS);
    if (!showScreenBroadcastPicker()) finish("failed");
  });
