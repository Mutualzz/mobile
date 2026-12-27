import {
  requireOptionalNativeModule,
  type EventSubscription,
} from "expo-modules-core";
import { Platform } from "react-native";

export type VoiceAudioOutput =
  | "speaker"
  | "phone"
  | "headset"
  | "bluetooth"
  | "";

const VOICE_ACTIONS = [
  "mute",
  "deafen",
  "disconnect",
  "speaker",
  "startScreenShare",
  "stopScreenShare",
] as const;

export type VoiceLiveActivityAction = (typeof VOICE_ACTIONS)[number];

export type VoiceLiveActivityProps = {
  title: string;
  channelEmoji: string;
  channelIconFileName: string;
  channelIconRounded: boolean;
  audioOutput: VoiceAudioOutput;
  canShareScreen: boolean;
  sharingScreen: boolean;
  channelName: string;
  spaceName: string;
  muted: boolean;
  deafened: boolean;
  spaceIconFileName: string;
  participantIconFileNames: string[];
  participantOverflow: number;
  accentColor: string;
  textColor: string;
  mutedTextColor: string;
  dangerColor: string;
  backgroundColor: string;
};

type NativeModule = {
  areActivitiesEnabled(): boolean;
  isModuleAvailable(): boolean;
  writeWidgetSnapshot?(json: string): void;
  reloadWidgets?(): void;
  reloadWidget?(kind: string): void;
  writeWidgetCredentials?(json: string): void;
  start(props: VoiceLiveActivityProps, deepLinkUrl: string): Promise<string>;
  update(props: VoiceLiveActivityProps): Promise<void>;
  end(): Promise<void>;
  requestScreenBroadcastStop?(): void;
  showScreenBroadcastPicker?(): void;
  addListener?(
    eventName: "onVoiceLiveActivityAction" | "onWidgetAction",
    listener: (event: { action: string }) => void,
  ): EventSubscription;
  addListener?(
    eventName: "onScreenBroadcast",
    listener: (event: { state: string }) => void,
  ): EventSubscription;
  appGroupPath?: string;
};

export const noopSubscription: EventSubscription = {
  remove() {
    return;
  },
};

function loadNativeModule(): NativeModule | null {
  if (Platform.OS !== "ios") return null;
  try {
    return requireOptionalNativeModule<NativeModule>("VoiceLiveActivity");
  } catch {
    return null;
  }
}

const native = loadNativeModule();

if (Platform.OS === "ios") {
  if (native == null) {
    console.warn(
      "[VoiceLiveActivity] Native module missing — this JS bundle needs a native binary built with modules/voice-live-activity (eas build / expo prebuild --clean && expo run:ios). OTA/Metro reload is not enough.",
    );
  } else {
    console.log("[VoiceLiveActivity] Native module linked");
  }
}

export function isVoiceLiveActivityModuleAvailable() {
  return native != null;
}

export function areVoiceLiveActivitiesEnabled() {
  if (!native) return false;
  try {
    return native.areActivitiesEnabled();
  } catch {
    return false;
  }
}

export function getVoiceLiveActivityAppGroupPath() {
  const path = native?.appGroupPath;
  return path && path.length > 0 ? path : null;
}

export async function startNativeVoiceLiveActivity(
  props: VoiceLiveActivityProps,
  deepLinkUrl: string,
) {
  if (!native) {
    throw new Error("VoiceLiveActivity native module is not linked");
  }
  return native.start(props, deepLinkUrl);
}

export async function updateNativeVoiceLiveActivity(
  props: VoiceLiveActivityProps,
) {
  if (!native) return;
  await native.update(props);
}

export async function endNativeVoiceLiveActivity() {
  if (!native) return;
  await native.end();
}

export function addVoiceLiveActivityActionListener(
  listener: (action: VoiceLiveActivityAction) => void,
) {
  if (!native || typeof native.addListener !== "function") {
    return noopSubscription;
  }

  try {
    return native.addListener("onVoiceLiveActivityAction", (event) => {
      const action = VOICE_ACTIONS.find((name) => name === event.action);
      if (action) listener(action);
    });
  } catch {
    return noopSubscription;
  }
}

export function writeNativeWidgetSnapshot(json: string) {
  try {
    const write = native?.writeWidgetSnapshot;
    if (typeof write !== "function") return;
    write.call(native, json);
  } catch {
    return;
  }
}

export function reloadNativeWidgets() {
  try {
    const reload = native?.reloadWidgets;
    if (typeof reload !== "function") return;
    reload.call(native);
  } catch {
    return;
  }
}

export function reloadNativeWidget(kind: string) {
  try {
    const reload = native?.reloadWidget;
    if (typeof reload !== "function") return;
    reload.call(native, kind);
  } catch {
    return;
  }
}

export function writeNativeWidgetCredentials(json: string) {
  try {
    const write = native?.writeWidgetCredentials;
    if (typeof write !== "function") return;
    write.call(native, json);
  } catch {
    return;
  }
}

export function addWidgetActionListener(listener: (action: string) => void) {
  if (!native || typeof native.addListener !== "function") {
    return noopSubscription;
  }

  try {
    return native.addListener("onWidgetAction", (event) => {
      if (typeof event?.action === "string" && event.action.length > 0) {
        listener(event.action);
      }
    });
  } catch {
    return noopSubscription;
  }
}

export type ScreenBroadcastState = "started" | "stopped";

export function addScreenBroadcastListener(
  listener: (state: ScreenBroadcastState) => void,
) {
  if (!native || typeof native.addListener !== "function") {
    return noopSubscription;
  }

  try {
    return native.addListener("onScreenBroadcast", (event) => {
      if (event?.state === "started" || event?.state === "stopped") {
        listener(event.state);
      }
    });
  } catch {
    return noopSubscription;
  }
}

export function requestScreenBroadcastStop() {
  try {
    const request = native?.requestScreenBroadcastStop;
    if (typeof request !== "function") return;
    request.call(native);
  } catch {
    return;
  }
}

export function isScreenBroadcastAvailable() {
  return typeof native?.showScreenBroadcastPicker === "function";
}

export function showScreenBroadcastPicker() {
  const show = native?.showScreenBroadcastPicker;
  if (typeof show !== "function") return false;
  try {
    show.call(native);
    return true;
  } catch {
    return false;
  }
}
