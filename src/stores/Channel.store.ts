import type { Snowflake } from "@mutualzz/types";
import {
  ChannelType,
  type APIChannel,
  type APIForumPostCreated,
  type APIMessage,
  type APIThreadList,
  type APIThreadMember,
} from "@mutualzz/types";
import { makeAutoObservable, observable, type ObservableMap } from "mobx";
import { makePersistable } from "mobx-persist-store";
import type { AppStore } from "./App.store";
import { Channel } from "./objects/Channel";
import { Message } from "./objects/Message";
import type { QueuedMessageAttachment } from "./objects/QueuedMessage";
import { omitBooleanRelations } from "@utils/apiRelations";
import AsyncStorage from "@react-native-async-storage/async-storage";
import i18n from "../i18n";

export interface OpenGroupDMOptions {
  recipientIds: Snowflake[];
  name?: string;
  iconUri?: string | null;
  iconMime?: string;
  rounded?: boolean;
}

export class ChannelStore {
  private readonly channels: ObservableMap<string, Channel>;
  collapsedCategories: ObservableMap<string, Set<string>>; // Space -> Set of collapsed category IDs

  active?: Channel | null;
  activeId?: Snowflake;

  mostRecentBySpace: ObservableMap<string, Snowflake | null> = observable.map();
  readonly forumFirstMessages: ObservableMap<Snowflake, Message> =
    observable.map();

  constructor(private readonly app: AppStore) {
    this.channels = observable.map();
    this.collapsedCategories = observable.map();

    makeAutoObservable(this);

    makePersistable(this, {
      name: "ChannelStore",
      properties: [
        {
          key: "collapsedCategories",
          serialize: (map: ObservableMap<string, Set<string>>) => {
            const obj: Record<string, string[]> = {};
            if (!map) return obj;
            map.forEach((set, key) => {
              obj[key] = Array.from(set ?? []);
            });
            return obj;
          },
          deserialize: (obj: Record<string, string[]>) => {
            const map = observable.map<string, Set<string>>();
            Object.entries(obj || {}).forEach(([key, arr]) => {
              map.set(key, new Set(arr));
            });
            return map;
          },
        },
        {
          key: "mostRecentBySpace",
          serialize: (map: ObservableMap<string, Snowflake | null>) => {
            const obj: Record<string, Snowflake | null> = {};
            if (!map) return obj;
            map.forEach((value, key) => {
              obj[key] = value;
            });
            return obj;
          },
          deserialize: (obj: Record<string, Snowflake | null>) => {
            const map = observable.map<string, Snowflake | null>();
            Object.entries(obj || {}).forEach(([key, value]) => {
              map.set(key, value);
            });
            return map;
          },
        },
      ],
      storage: AsyncStorage,
    });
  }

  async reopenDM(channelId: Snowflake) {
    const data = await this.app.rest.post<APIChannel>(
      `/channels/@me/${channelId}/open`,
    );
    return this.add(data);
  }

  closeDM(channelId: Snowflake) {
    this.remove(channelId);

    if (this.activeId === channelId) this.setActive();

    return this.app.rest.delete(`/channels/@me/${channelId}`);
  }

  getNavigableSpaceChannels(spaceId: Snowflake): Channel[] {
    const space = this.app.spaces.get(spaceId);
    const me = space?.members.me;
    if (!space || !me) return [];

    return space.channels.filter(
      (channel) => channel.isTextChannel && me.canViewChannel(channel),
    );
  }

  get dmMentionCount() {
    return this.dms.reduce(
      (total, channel) =>
        total + (this.app.readStates.get(channel.id)?.mentionCount ?? 0),
      0,
    );
  }

  get dms() {
    const dms = this.all.filter(
      (ch) => ch.type === ChannelType.DM || ch.type === ChannelType.GroupDM,
    );

    const callRank = (channelId: string) => {
      if (this.app.calls.isRingingForMe(channelId)) return 3;
      if (this.app.calls.isOutgoing(channelId)) return 2;
      if (this.app.calls.isActive(channelId)) return 1;
      return 0;
    };

    return dms.slice().sort((a, b) => {
      const aCall = callRank(a.id);
      const bCall = callRank(b.id);
      if (aCall !== bCall) return bCall - aCall;

      const aMentions = this.app.readStates.get(a.id)?.mentionCount ?? 0;
      const bMentions = this.app.readStates.get(b.id)?.mentionCount ?? 0;
      if (aMentions > 0 !== bMentions > 0) return bMentions > 0 ? 1 : -1;

      const aUnread = this.app.readStates.get(a.id)?.isUnread ? 1 : 0;
      const bUnread = this.app.readStates.get(b.id)?.isUnread ? 1 : 0;
      if (aUnread !== bUnread) return bUnread - aUnread;

      const aId = a.lastMessageId ?? a.lastMessage?.id;
      const bId = b.lastMessageId ?? b.lastMessage?.id;
      if (aId && bId) {
        try {
          const diff = BigInt(bId) - BigInt(aId);
          return diff > 0n ? 1 : diff < 0n ? -1 : 0;
        } catch {
          return 0;
        }
      }
      if (aId) return -1;
      if (bId) return 1;

      const aTime =
        a.lastMessage?.createdAt?.getTime() ?? a.updatedAt.getTime();
      const bTime =
        b.lastMessage?.createdAt?.getTime() ?? b.updatedAt.getTime();
      return bTime - aTime;
    });
  }

  get preferredChannel() {
    const spaceId = this.app.spaces.activeId ?? "@me";

    if (spaceId === "@me" || this.app.mode === "@me") {
      return this.getMostRecentChannelForSpace("@me") ?? this.dms[0];
    }

    const mostRecent = this.getMostRecentChannelForSpace(spaceId);
    const me = this.app.spaces.get(spaceId)?.members.me;
    if (
      mostRecent &&
      !mostRecent.isVoiceChannel &&
      (!me || me.canViewChannel(mostRecent)) &&
      !this.app.channelFollows.isHidden(spaceId, mostRecent)
    ) {
      return mostRecent;
    }

    return this.getFirstNavigableChannel(spaceId, [ChannelType.Text]);
  }

  setPreferredActive() {
    const preferred = this.preferredChannel;
    this.setActive(preferred?.id);
  }

  getMostRecentChannelForSpace(spaceId: string): Channel | undefined {
    const id = this.mostRecentBySpace.get(spaceId) ?? undefined;
    return id ? this.get(id) : undefined;
  }

  setMostRecentChannelForSpace(spaceId: string, id?: string | null) {
    if (id == null) this.mostRecentBySpace.delete(spaceId);
    else this.mostRecentBySpace.set(spaceId, id);
  }

  setMostRecentChannel(id?: string | null) {
    this.mostRecentBySpace.set(this.app.spaces.activeId ?? "@me", id ?? null);
  }

  setActive(id?: Snowflake) {
    this.active = (id ? this.get(id) : null) ?? null;
    this.activeId = this.active?.id;
  }

  add(channel: APIChannel): Channel {
    const data = omitBooleanRelations(channel, ["space", "parent"]);
    const exists = this.channels.get(data.id);
    if (exists) return exists;

    const newChannel = new Channel(this.app, data);
    this.channels.set(data.id, newChannel);
    return newChannel;
  }

  addAll(channels: APIChannel[]): Channel[] {
    return channels.map((channel) => this.add(channel));
  }

  upsert(channel: APIChannel): Channel {
    const existing = this.channels.get(channel.id);
    if (!existing) return this.add(channel);

    existing.update(omitBooleanRelations(channel, ["space", "parent"]));
    return existing;
  }

  upsertAll(channels: APIChannel[]): Channel[] {
    return channels.map((channel) => this.upsert(channel));
  }

  syncPrivateChannelsFromReady(readyChannels: APIChannel[]): Channel[] {
    const readyChannelIds = new Set(readyChannels.map((channel) => channel.id));

    for (const channel of this.all) {
      if (!channel.isDM && !channel.isGroupDM) continue;
      if (!readyChannelIds.has(channel.id)) this.channels.delete(channel.id);
    }

    return this.upsertAll(readyChannels);
  }

  resetAllMessages() {
    for (const channel of this.channels.values()) channel.resetMessages();
  }

  threadsForParent(parentId: Snowflake) {
    return this.all
      .filter((channel) => channel.isThread && channel.parentId === parentId)
      .sort(
        (first, second) =>
          (second.thread?.lastActivityAt.getTime() ?? 0) -
          (first.thread?.lastActivityAt.getTime() ?? 0),
      );
  }

  activeThreadsForParent(parentId: Snowflake) {
    return this.threadsForParent(parentId).filter(
      (channel) => !channel.threadArchived,
    );
  }

  joinedActiveThreadsForParent(parentId: Snowflake) {
    return this.activeThreadsForParent(parentId).filter(
      (channel) =>
        channel.threadJoined &&
        (!channel.space?.members.me ||
          channel.space.members.me.canViewChannel(channel)),
    );
  }

  threadForStarterMessage(messageId: Snowflake) {
    return (
      this.all.find(
        (channel) =>
          channel.isThread && channel.thread?.starterMessageId === messageId,
      ) ?? null
    );
  }

  async fetchThreads(
    parentId: Snowflake,
    archived = false,
    before?: Date | null,
    tagIds: Snowflake[] = [],
  ) {
    const query = new URLSearchParams({ archived: String(archived) });
    if (before) query.set("before", before.toISOString());
    if (tagIds.length > 0) query.set("tagIds", tagIds.join(","));
    const result = await this.app.rest.get<APIThreadList>(
      `/channels/${parentId}/threads?${query.toString()}`,
    );
    for (const message of result?.firstMessages ?? [])
      this.setForumFirstMessage(message);
    return {
      threads: (result?.threads ?? []).map((thread) => this.upsert(thread)),
      hasMore: result?.hasMore ?? false,
    };
  }

  forumFirstMessage(threadId: Snowflake) {
    return (
      this.channels.get(threadId)?.messages.get(threadId) ??
      this.forumFirstMessages.get(threadId) ??
      null
    );
  }

  setForumFirstMessage(message: APIMessage) {
    if (message.id !== message.channelId) return;
    const existing = this.forumFirstMessages.get(message.id);
    if (existing) existing.update(message);
    else
      this.forumFirstMessages.set(message.id, new Message(this.app, message));
  }

  pruneForumPostTags(forumId: Snowflake, validTagIds: Snowflake[]) {
    const valid = new Set(validTagIds);
    for (const post of this.threadsForParent(forumId)) {
      if (!post.thread) continue;
      const kept = post.thread.appliedTagIds.filter((tagId) =>
        valid.has(tagId),
      );
      if (kept.length !== post.thread.appliedTagIds.length)
        post.thread.appliedTagIds = kept;
    }
  }

  removeForumFirstMessage(messageId: Snowflake) {
    this.forumFirstMessages.delete(messageId);
  }

  async createForumPost(
    forumId: Snowflake,
    body: {
      name: string;
      content: string;
      appliedTagIds: Snowflake[];
      attachments: QueuedMessageAttachment[];
    },
  ) {
    const form = new FormData();
    form.append("name", body.name);
    if (body.content) form.append("content", body.content);
    form.append("appliedTagIds", JSON.stringify(body.appliedTagIds));
    body.attachments.forEach((attachment) => {
      form.append("attachments", {
        uri: attachment.uri,
        type: attachment.type,
        name: attachment.name,
      } as unknown as Blob);
      form.append("attachmentSpoilers[]", String(attachment.spoiler ?? false));
    });
    const created = await this.app.rest.postFormData<APIForumPostCreated>(
      `/channels/${forumId}/forum-posts`,
      form,
    );
    this.setForumFirstMessage(created.message);
    return this.upsert(created.thread);
  }

  async createThread(
    parentId: Snowflake,
    body: {
      name: string;
      private?: boolean;
      messageId?: Snowflake;
      autoArchiveMinutes?: number;
    },
  ) {
    const thread = await this.app.rest.post<APIChannel>(
      `/channels/${parentId}/threads`,
      body,
    );
    return this.upsert(thread);
  }

  async updateThread(
    threadId: Snowflake,
    body: {
      name?: string;
      archived?: boolean;
      locked?: boolean;
      autoArchiveMinutes?: number;
      invitable?: boolean;
      rateLimitPerUser?: number;
      appliedTagIds?: Snowflake[];
      pinned?: boolean;
    },
  ) {
    const thread = await this.app.rest.patch<APIChannel>(
      `/channels/${threadId}/thread`,
      body,
    );
    return this.upsert(thread);
  }

  async joinThread(threadId: Snowflake) {
    await this.app.rest.put(`/channels/${threadId}/thread-members/@me`);
    this.get(threadId)?.setThreadJoined(true);
  }

  async leaveThread(threadId: Snowflake) {
    await this.app.rest.delete(`/channels/${threadId}/thread-members/@me`);
    this.get(threadId)?.setThreadJoined(false);
  }

  addThreadMember(threadId: Snowflake, userId: Snowflake) {
    return this.app.rest.put(`/channels/${threadId}/thread-members/${userId}`);
  }

  removeThreadMember(threadId: Snowflake, userId: Snowflake) {
    return this.app.rest.delete(
      `/channels/${threadId}/thread-members/${userId}`,
    );
  }

  async fetchThreadMembers(threadId: Snowflake) {
    return (
      (await this.app.rest.get<APIThreadMember[]>(
        `/channels/${threadId}/thread-members`,
      )) ?? []
    );
  }

  async deleteThread(threadId: Snowflake) {
    await this.app.rest.delete(`/channels/${threadId}`);
    this.removeThread(threadId);
  }

  removeThread(threadId: Snowflake) {
    this.channels.delete(threadId);
    this.forumFirstMessages.delete(threadId);
  }

  removeThreadsOfParent(parentId: Snowflake) {
    for (const thread of this.threadsForParent(parentId))
      this.removeThread(thread.id);
  }

  update(channel: APIChannel) {
    this.channels
      .get(channel.id)
      ?.update(omitBooleanRelations(channel, ["space", "parent"]));
  }

  get(id: Snowflake) {
    return this.channels.get(id);
  }

  remove(id: string) {
    this.channels.delete(id);
  }

  get all() {
    return Array.from(this.channels.values());
  }

  get count() {
    return this.channels.size;
  }

  getDMChannel(userOne: Snowflake, userTwo: Snowflake) {
    return this.all
      .filter((ch) => ch.type === ChannelType.DM)
      .find(
        (ch) =>
          ch.recipientIds?.includes(userOne) &&
          ch.recipientIds?.includes(userTwo),
      );
  }

  async openDM(recipientId: Snowflake): Promise<Channel> {
    const meId = this.app.account!.id;
    const existing = this.getDMChannel(meId, recipientId);
    if (existing) {
      this.setActive(existing.id);
      this.setMostRecentChannelForSpace("@me", existing.id);
      return existing;
    }

    const data = await this.app.rest.post<
      APIChannel,
      { recipientId: Snowflake }
    >(`/channels/@me`, { recipientId });

    const channel = this.add(data);
    this.setActive(channel.id);
    this.setMostRecentChannelForSpace("@me", channel.id);
    return channel;
  }

  getGroupDMChannel(users: Snowflake[]) {
    return this.all
      .filter((ch) => ch.type === ChannelType.GroupDM)
      .find((ch) => {
        const recipientIds = ch.recipientIds ?? [];
        return (
          users.every((u) => recipientIds.includes(u)) &&
          recipientIds.length === users.length
        );
      });
  }

  async openGroupDM({
    recipientIds,
    name,
    iconUri,
    iconMime,
    rounded,
  }: OpenGroupDMOptions): Promise<Channel> {
    if (recipientIds.length > 9) {
      throw new Error(i18n.t("groupDm.maxRecipients", { ns: "chat" }));
    }

    const formData = new FormData();
    formData.append("recipientIds", JSON.stringify(recipientIds));

    if (name?.trim()) formData.append("name", name.trim());
    if (iconUri) {
      formData.append("icon", {
        uri: iconUri,
        type: iconMime ?? "image/jpeg",
        name: "group-icon.jpg",
      } as unknown as Blob);
    }
    if (rounded) formData.append("rounded", "true");

    const data = await this.app.rest.postFormData<APIChannel>(
      `/channels/@me/group`,
      formData,
    );

    const channel = this.add(data);
    this.setActive(channel.id);
    this.setMostRecentChannelForSpace("@me", channel.id);
    return channel;
  }

  leaveGroupDM(channelId: Snowflake) {
    this.remove(channelId);

    if (this.activeId === channelId) this.setActive();

    return this.app.rest.delete(`/channels/@me/group/${channelId}`);
  }

  async addGroupDMRecipient(channelId: Snowflake, recipientId: Snowflake) {
    await this.app.rest.put(`/channels/@me/group/${channelId}/recipients`, {
      recipientId,
    });

    const fresh = await this.app.rest.get<APIChannel>(`/channels/${channelId}`);
    const existing = this.get(channelId);
    if (existing) existing.update(fresh);
    else this.add(fresh);
    return this.get(channelId) ?? this.add(fresh);
  }

  async removeGroupDMRecipient(channelId: Snowflake, userId: Snowflake) {
    await this.app.rest.delete(
      `/channels/@me/group/${channelId}/recipients/${userId}`,
    );

    const fresh = await this.app.rest.get<APIChannel>(`/channels/${channelId}`);
    const existing = this.get(channelId);
    if (existing) existing.update(fresh);
    else this.add(fresh);
    return this.get(channelId) ?? this.add(fresh);
  }

  async updateGroupDM(channelId: Snowflake, formData: FormData) {
    const data = await this.app.rest.patchFormData<APIChannel>(
      `/channels/${channelId}`,
      formData,
    );
    const existing = this.get(channelId);
    if (existing) existing.update(data);
    else this.add(data);
    return this.get(channelId) ?? this.add(data);
  }

  deleteGroupDM(channelId: Snowflake) {
    this.remove(channelId);

    if (this.activeId === channelId) this.setActive();

    return this.app.rest.delete(`/channels/@me/group/${channelId}/delete`);
  }

  clear() {
    this.active = null;
    this.activeId = undefined;
    this.mostRecentBySpace.clear();
    this.channels.clear();
  }

  has(id: string) {
    return this.channels.has(id);
  }

  sortPosition(channels: Channel[]) {
    return channels.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  }

  toggleCategoryCollapse(spaceId: string, categoryId: string) {
    if (!this.collapsedCategories.has(spaceId))
      this.collapsedCategories.set(spaceId, new Set());

    const spaceCollapsed = this.collapsedCategories.get(spaceId)!;
    const next = new Set(spaceCollapsed);
    if (next.has(categoryId)) next.delete(categoryId);
    else next.add(categoryId);
    this.collapsedCategories.set(spaceId, next);
  }

  isCategoryCollapsed(spaceId: string, categoryId: string): boolean {
    return this.collapsedCategories.get(spaceId)?.has(categoryId) ?? false;
  }

  resetCollapsedCategories() {
    this.collapsedCategories.clear();
  }

  getSpaceVisibleChannels(spaceId: string, types?: ChannelType[]): Channel[] {
    const space = this.app.spaces.get(spaceId);
    if (!space) return [];

    const me = space.members.me;
    if (!me) return [];

    const all = space.channels;
    const collapsed =
      this.collapsedCategories.get(spaceId) || new Set<string>();

    const follows = this.app.channelFollows;
    const hidesUnfollowed = follows.hidesUnfollowed(spaceId);
    const activeChannel = this.active;
    const previewedChannelId = activeChannel?.isThread
      ? activeChannel.parentId
      : activeChannel?.id;

    const viewableNonCats = all.filter((ch) => {
      if (ch.type === ChannelType.Category) return false;
      if (types && types.length && !types.includes(ch.type)) return false;
      if (
        hidesUnfollowed &&
        ch.id !== previewedChannelId &&
        follows.isHidden(spaceId, ch)
      )
        return false;
      return me.canViewChannel(ch);
    });

    const categoryIdsToShow = new Set(
      viewableNonCats
        .map((c) => c.parentId)
        .filter((id): id is string => Boolean(id)),
    );

    const visibleNonCats = viewableNonCats.filter((ch) => {
      const parentId = ch.parentId ?? null;
      return !(parentId && collapsed.has(parentId));
    });

    const visibleCategories = all.filter((ch) => {
      if (ch.type !== ChannelType.Category) return false;

      const hasVisibleChildren = categoryIdsToShow.has(ch.id);
      if (hasVisibleChildren) return true;
      if (hidesUnfollowed && !follows.isFollowed(spaceId, ch)) return false;

      return me.canViewChannel(ch);
    });

    return this.sortPosition([...visibleCategories, ...visibleNonCats]);
  }

  compareChannels = (a: Channel, b: Channel): number =>
    (a.position ?? -1) - (b.position ?? -1);

  getLastPositionInCategory(
    categoryId: string | null,
    channels: Channel[],
  ): number {
    const inCategory = channels.filter((c) => c.parent?.id === categoryId);
    if (inCategory.length === 0) return -1;
    return Math.max(...inCategory.map((c) => c.position));
  }

  getFirstNavigableChannel(
    spaceId: string,
    types: ChannelType[] = [ChannelType.Text],
  ): Channel | undefined {
    const visibleChannels = this.getSpaceVisibleChannels(spaceId, types);

    return visibleChannels.find((channel) => {
      if (channel.type === ChannelType.Category) return false;
      if (types.length > 0) return types.includes(channel.type);
      return true;
    });
  }

  setChannelOrder(spaceId: Snowflake, newOrder: Channel[]) {
    let currentCategory: Channel | null = null;

    const order = newOrder.map((channel, index) => {
      if (channel.type === ChannelType.Category) {
        currentCategory = channel;
        channel.setParent(null);
        channel.position = index;
      } else {
        channel.setParent(currentCategory);
        channel.position = index;
      }

      this.channels.set(channel.id, channel);
      return channel;
    });

    const payload = order.map((channel) => ({
      id: channel.id,
      parentId: channel.parentId ? channel.parentId : null,
      position: channel.position,
    }));

    return this.app.rest.patch(`/channels/bulk`, {
      spaceId,
      channels: payload,
    });
  }

  private findParentCategoryId(allChannels: Channel[], channelIndex: number) {
    const channel = allChannels[channelIndex];
    if (!channel.parent) return null;

    for (let i = channelIndex - 1; i >= 0; i--) {
      const previousChannel = allChannels[i];

      if (
        previousChannel.type === ChannelType.Category &&
        previousChannel.id === channel.parent.id
      )
        return previousChannel.id;
    }

    return null;
  }

  async resolve(id: Snowflake, force = false) {
    if (this.has(id) && !force) return this.get(id);
    const channel = await this.app.rest.get<APIChannel>(`/channels/${id}`);
    if (!channel) return undefined;
    if (this.has(channel.id)) {
      this.update(channel);
      return this.get(channel.id);
    }
    return this.add(channel);
  }
}
