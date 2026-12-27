import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { useAppStore } from "@hooks/useStores";
import {
  buildOverwriteDraftMap,
  createEmptyOverwriteDraft,
  formatRestError,
  getChannelAccess,
  getDirtyOverwriteKeys,
  getInheritedOverwriteState,
  grantChannelAccess,
  hasOverwriteChanges,
  isOverwriteMapSynced,
  makeOverwriteKey,
  overwriteKey,
  parseOverwriteKey,
  rebaseOverwriteDrafts,
  revokeChannelAccess,
  serializeOverwriteDraftMap,
  setChannelPrivate,
  setOverwriteDraft,
  type ChannelAccessContext,
  type OverwriteDraft,
} from "@mutualzz/client";
import type { PermissionFlag } from "@mutualzz/bitfield";
import type { APIChannel } from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";
import { makeAutoObservable, observable, runInAction } from "mobx";
import { useEffect, useState } from "react";

export interface OverwriteTarget {
  key: string;
  id: string;
  kind: "role" | "member";
  roleName?: string;
  label: string;
  color?: string;
}

export class ChannelOverwriteDrafts {
  drafts = new Map<string, OverwriteDraft>();
  bases = new Map<string, OverwriteDraft>();
  saving = false;
  error: string | null = null;

  constructor(
    private readonly app: AppStore,
    readonly channel: Channel,
  ) {
    const synced = buildOverwriteDraftMap(channel.overwrites);
    this.drafts = new Map(synced);
    this.bases = new Map(synced);
    makeAutoObservable(
      this,
      {
        drafts: observable.shallow,
        bases: observable.shallow,
      },
      { autoBind: true },
    );
  }

  get fingerprint() {
    return this.channel.overwrites
      .map(
        (overwrite) =>
          `${overwriteKey(overwrite)}:${overwrite.allow.bits}:${overwrite.deny.bits}:${overwrite.updatedAt.getTime()}`,
      )
      .join("|");
  }

  get dirtyKeys() {
    return getDirtyOverwriteKeys(this.drafts, this.bases);
  }

  get isDirty() {
    return hasOverwriteChanges(this.drafts, this.bases);
  }

  get everyoneKey() {
    return makeOverwriteKey(this.accessContext.spaceId, "role");
  }

  get accessContext(): ChannelAccessContext {
    return (
      this.channel.accessContext ?? {
        spaceId: this.channel.spaceId ?? "",
        roles: [],
        parentDrafts: null,
      }
    );
  }

  get access() {
    return getChannelAccess(this.drafts, this.accessContext);
  }

  get category() {
    return this.channel.isCategory ? null : (this.channel.parent ?? null);
  }

  get isSynced() {
    return isOverwriteMapSynced(this.drafts);
  }

  get targets(): OverwriteTarget[] {
    return [
      this.everyoneKey,
      ...[...this.drafts.keys()].filter((key) => key !== this.everyoneKey),
    ].map((key) => this.target(key));
  }

  target(key: string): OverwriteTarget {
    const space = this.channel.space;
    const { id, kind } = parseOverwriteKey(key);
    if (kind === "role") {
      const role = space?.roles.get(id);
      return {
        key,
        id,
        kind,
        label: role ? markdownToPlainText(role.name) : id,
        roleName: role?.name,
        color: role?.color,
      };
    }
    const member = space?.members.get(id);
    return { key, id, kind, label: member?.displayName ?? id };
  }

  draft(key: string) {
    return this.drafts.get(key) ?? createEmptyOverwriteDraft();
  }

  inheritedState(key: string, flag: PermissionFlag) {
    return getInheritedOverwriteState(
      this.accessContext.parentDrafts,
      key,
      flag,
    );
  }

  sync() {
    const synced = buildOverwriteDraftMap(this.channel.overwrites);
    this.drafts = rebaseOverwriteDrafts(this.drafts, this.bases, synced);
    this.bases = synced;
  }

  update(key: string, draft: OverwriteDraft) {
    this.drafts = setOverwriteDraft(
      this.drafts,
      key,
      draft,
      this.accessContext.spaceId,
    );
  }

  add(id: string, kind: "role" | "member") {
    const key = makeOverwriteKey(id, kind);
    if (!this.drafts.has(key)) this.update(key, createEmptyOverwriteDraft());
    return key;
  }

  remove(key: string) {
    this.drafts.delete(key);
  }

  setPrivate(isPrivate: boolean) {
    const next = setChannelPrivate(this.drafts, isPrivate, this.accessContext);
    const space = this.channel.space;
    const me = space?.members.me;
    if (!isPrivate || !space || !me) {
      this.drafts = next;
      return;
    }

    const isAlwaysAllowed =
      me.userId === space.ownerId || me.hasPermission("Administrator");
    const keepsAccess = getChannelAccess(next, this.accessContext).entries.some(
      ({ id, kind }) =>
        kind === "member" ? id === me.userId : me.memberRoleIds.includes(id),
    );
    this.drafts =
      isAlwaysAllowed || keepsAccess
        ? next
        : grantChannelAccess(next, makeOverwriteKey(me.userId, "member"));
  }

  grant(id: string, kind: "role" | "member") {
    this.drafts = grantChannelAccess(this.drafts, makeOverwriteKey(id, kind));
  }

  revoke(key: string) {
    this.drafts = revokeChannelAccess(this.drafts, key, this.accessContext);
  }

  syncWithCategory() {
    this.drafts = new Map();
  }

  reset() {
    this.drafts = new Map(this.bases);
    this.error = null;
  }

  async saveAll(fallbackError: string) {
    const space = this.channel.space;
    this.saving = true;
    this.error = null;

    try {
      const data = await this.app.rest.put<APIChannel>(
        `/channels/${this.channel.id}/permissions`,
        serializeOverwriteDraftMap(this.drafts),
      );
      runInAction(() => {
        space?.updateChannel(data);
        this.sync();
      });
    } catch (saveError) {
      runInAction(() => {
        this.error = formatRestError(saveError, fallbackError);
      });
    } finally {
      runInAction(() => {
        this.saving = false;
      });
      space?.members.me?.invalidateChannelPermCache?.();
    }
  }
}

export function useChannelOverwriteDrafts(channel: Channel) {
  const app = useAppStore();
  const [drafts] = useState(() => new ChannelOverwriteDrafts(app, channel));
  const fingerprint = drafts.fingerprint;

  useEffect(() => {
    drafts.sync();
  }, [drafts, fingerprint]);

  return drafts;
}
