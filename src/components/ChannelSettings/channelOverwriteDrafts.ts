import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { useAppStore } from "@hooks/useStores";
import {
  buildOverwriteDraftMap,
  formatRestError,
  getDirtyOverwriteKeys,
  makeOverwriteKey,
  overwriteDraftsEqual,
  overwriteKey,
  parseOverwriteKey,
  serializeOverwriteDraft,
  type OverwriteDraft,
} from "@mutualzz/client";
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
    return this.dirtyKeys.size > 0;
  }

  get targets(): OverwriteTarget[] {
    const space = this.channel.space;
    return [...this.drafts.keys()].map((key) => {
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
    });
  }

  target(key: string) {
    return this.targets.find((target) => target.key === key) ?? null;
  }

  sync() {
    const synced = buildOverwriteDraftMap(this.channel.overwrites);
    const nextDrafts = new Map(synced);

    for (const [key, draft] of this.drafts.entries()) {
      const oldBase = this.bases.get(key);
      if (oldBase && !overwriteDraftsEqual(draft, oldBase)) {
        nextDrafts.set(key, draft);
      } else if (!oldBase && !synced.has(key)) {
        nextDrafts.set(key, draft);
      }
    }

    this.drafts = nextDrafts;
    this.bases = synced;
  }

  update(key: string, draft: OverwriteDraft) {
    this.drafts.set(key, draft);
  }

  add(id: string, kind: "role" | "member") {
    const key = makeOverwriteKey(id, kind);
    if (!this.drafts.has(key)) this.drafts.set(key, { allow: 0n, deny: 0n });
    return key;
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
      for (const key of this.dirtyKeys) {
        const draft = this.drafts.get(key);
        if (!draft) continue;
        const { id, kind } = parseOverwriteKey(key);
        const data = await this.app.rest.put<APIChannel>(
          `/channels/${this.channel.id}/permissions/${id}?type=${kind}`,
          serializeOverwriteDraft(draft),
        );
        runInAction(() => {
          space?.updateChannel(data);
          this.bases.set(key, { ...draft });
        });
      }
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

  async remove(key: string) {
    const space = this.channel.space;
    if (this.bases.has(key)) {
      const { id, kind } = parseOverwriteKey(key);
      const data = await this.app.rest
        .delete<APIChannel>(
          `/channels/${this.channel.id}/permissions/${id}?type=${kind}`,
        )
        .catch(() => null);
      if (!data) return;
      space?.updateChannel(data);
    }

    runInAction(() => {
      this.drafts.delete(key);
      this.bases.delete(key);
    });
    space?.members.me?.invalidateChannelPermCache?.();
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
