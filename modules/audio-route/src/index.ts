import {
  requireOptionalNativeModule,
  type EventSubscription,
} from "expo-modules-core";

type HeadsetChangedEvent = {
  connected: boolean;
  bypassed?: boolean;
};

type AudioRouteNativeModule = {
  isHeadsetConnected(): boolean;
  isBluetoothConnected?(): boolean;
  setSpeakerOn(enabled: boolean): void;
  setHeadsetBypassed?(bypassed: boolean): void;
  reset(): void;
  addListener(
    eventName: "onHeadsetChanged",
    listener: (event: HeadsetChangedEvent) => void,
  ): EventSubscription;
};

const AudioRoute =
  requireOptionalNativeModule<AudioRouteNativeModule>("AudioRoute");

export const isAudioRouteAvailable = () => AudioRoute != null;

export const isHeadsetConnected = () =>
  AudioRoute?.isHeadsetConnected() ?? false;

export const isBluetoothConnected = () =>
  AudioRoute?.isBluetoothConnected?.() ?? false;

export const setSpeakerOn = (enabled: boolean) => {
  AudioRoute?.setSpeakerOn(enabled);
};

export const canBypassHeadset = () =>
  typeof AudioRoute?.setHeadsetBypassed === "function";

export const setHeadsetBypassed = (bypassed: boolean) => {
  AudioRoute?.setHeadsetBypassed?.(bypassed);
};

export const resetAudioRoute = () => {
  AudioRoute?.reset();
};

export const addHeadsetListener = (
  listener: (connected: boolean, bypassed: boolean) => void,
) =>
  AudioRoute?.addListener("onHeadsetChanged", (event) =>
    listener(event.connected, event.bypassed ?? false),
  ) ?? null;
