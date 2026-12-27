import type {
  APIChannelFollow,
  APISpaceChannelFollows,
  Snowflake,
} from "@mutualzz/types";
import { ChannelType, isChannelFollowed } from "@mutualzz/types";
import type { PatchSpaceChannelFollows } from "@mutualzz/validators";
import { makeAutoObservable, observable, runInAction } from "mobx";
import type { AppStore } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";

export class SpaceChannelFollowsStore {
  private readonly follows = observable.map<string, APISpaceChannelFollows>();

  constructor(private readonly app: AppStore) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  clear() {
    this.follows.clear();
  }

  replaceAll(items: APISpaceChannelFollows[]) {
    this.follows.clear();
    for (const item of items) this.follows.set(item.spaceId, item);
  }

  upsert(item: APISpaceChannelFollows) {
    this.follows.set(item.spaceId, item);
  }

  get(spaceId: Snowflake): APISpaceChannelFollows {
    return (
      this.follows.get(spaceId) ?? {
        spaceId,
        hideUnfollowed: false,
        follows: [],
      }
    );
  }

  hidesUnfollowed(spaceId: Snowflake) {
    return this.follows.get(spaceId)?.hideUnfollowed ?? false;
  }

  ownFollow(spaceId: Snowflake, channelId: Snowflake): boolean | undefined {
    return this.follows
      .get(spaceId)
      ?.follows.find((follow) => follow.channelId === channelId)?.followed;
  }

  isFollowed(spaceId: Snowflake, channel: Channel): boolean {
    const target = this.followTarget(channel);
    return isChannelFollowed(
      this.get(spaceId).follows,
      target.channelId,
      target.parentId,
    );
  }

  isHidden(spaceId: Snowflake, channel: Channel): boolean {
    if (!this.hidesUnfollowed(spaceId)) return false;
    if (channel.type === ChannelType.Category) return false;
    return !this.isFollowed(spaceId, channel);
  }

  private followTarget(channel: Channel) {
    if (channel.isThread && channel.parentId) {
      const parent = this.app.channels.get(channel.parentId);
      return {
        channelId: channel.parentId,
        parentId: parent?.parentId ?? null,
      };
    }
    return { channelId: channel.id, parentId: channel.parentId ?? null };
  }

  private applyLocally(spaceId: Snowflake, body: PatchSpaceChannelFollows) {
    const current = this.get(spaceId);
    const followsById = new Map<string, APIChannelFollow>(
      current.follows.map((follow) => [follow.channelId, follow]),
    );
    if (body.hideUnfollowed && followsById.size === 0) {
      for (const channel of this.app.spaces.get(spaceId)?.channels ?? []) {
        if (channel.isThread) continue;
        if (channel.type !== ChannelType.Category && channel.parentId) continue;
        followsById.set(channel.id, { channelId: channel.id, followed: true });
      }
    }
    for (const change of body.follows ?? []) {
      if (change.followed === null) followsById.delete(change.channelId);
      else
        followsById.set(change.channelId, {
          channelId: change.channelId,
          followed: change.followed,
        });
    }
    this.follows.set(spaceId, {
      spaceId,
      hideUnfollowed: body.hideUnfollowed ?? current.hideUnfollowed,
      follows: [...followsById.values()],
    });
  }

  async patch(
    spaceId: Snowflake,
    body: PatchSpaceChannelFollows,
  ): Promise<APISpaceChannelFollows | null> {
    const previous = this.follows.get(spaceId);
    this.applyLocally(spaceId, body);
    try {
      const result = await this.app.rest.patch<
        APISpaceChannelFollows,
        PatchSpaceChannelFollows
      >(`/spaces/${spaceId}/members/@me/channel-follows`, body);
      if (result) this.upsert(result);
      return result;
    } catch (error) {
      runInAction(() => {
        if (previous) this.follows.set(spaceId, previous);
        else this.follows.delete(spaceId);
      });
      throw error;
    }
  }

  setFollowed(spaceId: Snowflake, channel: Channel, followed: boolean) {
    const changes: PatchSpaceChannelFollows["follows"] = [
      { channelId: channel.id, followed },
    ];
    if (channel.type === ChannelType.Category) {
      for (const child of this.app.spaces.get(spaceId)?.channels ?? []) {
        if (child.parentId !== channel.id) continue;
        if (this.ownFollow(spaceId, child.id) === undefined) continue;
        changes.push({ channelId: child.id, followed: null });
      }
    }
    if (!followed && !this.hidesUnfollowed(spaceId))
      return this.patch(spaceId, { hideUnfollowed: true, follows: changes });
    return this.patch(spaceId, { follows: changes });
  }

  setShowAll(spaceId: Snowflake, showAll: boolean) {
    return this.patch(spaceId, { hideUnfollowed: !showAll });
  }
}
