import { observable, runInAction } from "mobx";

const nudgeState = observable({ pending: false, show: false });

export const isProfileNudgePending = () => nudgeState.pending;

export const shouldShowProfileNudge = () => nudgeState.show;

export const setProfileNudgePending = (pending: boolean) =>
  runInAction(() => {
    nudgeState.pending = pending;
    if (!pending) nudgeState.show = false;
  });

export const requestProfileNudge = () =>
  runInAction(() => {
    nudgeState.pending = true;
    nudgeState.show = true;
  });
