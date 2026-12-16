import { observable, runInAction } from "mobx";

const requestedChannelId = observable.box<string | null>(null);

export const requestDMCallSheet = (channelId: string) =>
  runInAction(() => requestedChannelId.set(String(channelId)));

export const getRequestedDMCallSheet = () => requestedChannelId.get();

export const clearDMCallSheetRequest = () =>
  runInAction(() => requestedChannelId.set(null));
