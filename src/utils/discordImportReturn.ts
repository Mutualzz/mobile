import { observable, runInAction } from "mobx";

const pendingGuild = observable.box<string | null>(null);

export const getPendingDiscordImportGuild = () => pendingGuild.get();

export const setPendingDiscordImportGuild = (guildId: string | null) =>
  runInAction(() => pendingGuild.set(guildId));
