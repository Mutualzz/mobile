import { observable, runInAction } from "mobx";
import { useEffect } from "react";

export type CallViewerKind = "camera" | "screen";

export interface CallViewerTarget {
  kind: CallViewerKind;
  userId: string;
}

const focusTarget = observable.box<CallViewerTarget | null>(null, {
  deep: false,
});
const viewerOpen = observable.box(false);
const playerHidden = observable.box(false);
const openCallPages = observable.map<string, number>();

export const getCallFocusTarget = () => focusTarget.get();

export const getCallViewerTarget = () =>
  viewerOpen.get() ? focusTarget.get() : null;

export const isCallPlayerHidden = () => playerHidden.get();

export const isCallPageOpen = (channelId: string | null) =>
  !!channelId && (openCallPages.get(channelId) ?? 0) > 0;

export const openCallViewer = (target: CallViewerTarget) =>
  runInAction(() => {
    focusTarget.set(target);
    viewerOpen.set(true);
    playerHidden.set(false);
  });

export const openStreamViewer = (userId: string) =>
  openCallViewer({ kind: "screen", userId });

export const openCameraViewer = (userId: string) =>
  openCallViewer({ kind: "camera", userId });

export const closeCallViewer = () => runInAction(() => viewerOpen.set(false));

export const clearCallFocus = () =>
  runInAction(() => {
    focusTarget.set(null);
    viewerOpen.set(false);
  });

export const hideCallPlayer = () => runInAction(() => playerHidden.set(true));

export const useCallPage = (channelId: string | null, active: boolean) => {
  useEffect(() => {
    if (!channelId || !active) return;
    runInAction(() =>
      openCallPages.set(channelId, (openCallPages.get(channelId) ?? 0) + 1),
    );
    return () =>
      runInAction(() => {
        const remaining = (openCallPages.get(channelId) ?? 1) - 1;
        if (remaining > 0) openCallPages.set(channelId, remaining);
        else openCallPages.delete(channelId);
      });
  }, [channelId, active]);
};
