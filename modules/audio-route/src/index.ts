import {
  requireOptionalNativeModule,
  type EventSubscription,
} from "expo-modules-core";

type HeadsetChangedEvent = {
  connected: boolean;
};

type AudioRouteNativeModule = {
  isHeadsetConnected(): boolean;
  setSpeakerOn(enabled: boolean): void;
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

export const setSpeakerOn = (enabled: boolean) => {
  AudioRoute?.setSpeakerOn(enabled);
};

export const resetAudioRoute = () => {
  AudioRoute?.reset();
};

export const addHeadsetListener = (listener: (connected: boolean) => void) =>
  AudioRoute?.addListener("onHeadsetChanged", (event) =>
    listener(event.connected),
  ) ?? null;
