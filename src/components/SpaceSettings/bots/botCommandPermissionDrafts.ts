import type { APISpaceBotCommands, Snowflake } from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import type { Space } from "@stores/objects/Space";
import { makeAutoObservable, observable, runInAction } from "mobx";
import {
  ALL_COMMANDS,
  havePermissionsChanged,
  type PermissionDrafts,
  type PermissionTarget,
  savedPermissions,
  setPermission,
  spaceBotCommandsKey,
} from "./botCommandPermissions.utils";

export class BotCommandPermissionDrafts {
  data: APISpaceBotCommands | null = null;
  drafts: PermissionDrafts = {};
  saving = false;

  constructor(
    private readonly app: AppStore,
    readonly space: Space,
    readonly applicationId: Snowflake,
  ) {
    makeAutoObservable(
      this,
      { data: observable.ref, drafts: observable.ref },
      { autoBind: true },
    );
  }

  get dirtyKeys() {
    const { data, drafts } = this;
    if (!data) return [];
    return Object.keys(drafts).filter(
      (key) =>
        (key === ALL_COMMANDS || data.commands.some(({ id }) => id === key)) &&
        havePermissionsChanged(savedPermissions(data, key), drafts[key]),
    );
  }

  get isDirty() {
    return this.dirtyKeys.length > 0;
  }

  setData(data: APISpaceBotCommands) {
    this.data = data;
  }

  permissions(commandKey: string) {
    if (!this.data) return [];
    return this.drafts[commandKey] ?? savedPermissions(this.data, commandKey);
  }

  change(commandKey: string, target: PermissionTarget, allow: boolean | null) {
    this.drafts = {
      ...this.drafts,
      [commandKey]: setPermission(this.permissions(commandKey), target, allow),
    };
  }

  async save() {
    const base = `/spaces/${this.space.id}/bots/${this.applicationId}`;
    this.saving = true;

    try {
      for (const key of this.dirtyKeys)
        await this.app.rest.put(
          key === ALL_COMMANDS
            ? `${base}/permissions`
            : `${base}/commands/${key}/permissions`,
          { permissions: this.drafts[key] },
        );
    } finally {
      runInAction(() => {
        this.saving = false;
      });
      void this.app.queryClient.invalidateQueries({
        queryKey: spaceBotCommandsKey(this.space.id, this.applicationId),
      });
      void this.app.queryClient.invalidateQueries({
        queryKey: ["channel-commands"],
      });
    }
  }
}
