import { markChatGuideTodosDone } from "@components/SpaceGuide/spaceGuide.utils";
import { Logger } from "@mutualzz/logger";
import {
  type APIChannel,
  type APIMessage,
  type APIMessageReactionEmoji,
  type APIThreadMetadata,
  CDNRoutes,
  type ChannelIconFormat,
  ChannelType,
  ImageFormat,
  type Sizes,
  type Snowflake,
} from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import { MessageStore } from "@stores/Message.store";
import type { Space } from "@stores/objects/Space";
import { makeAutoObservable, observable } from "mobx";
import type { QueuedMessage } from "./QueuedMessage";
import {
  buildOverwriteDraftMap,
  type ChannelAccessContext,
  isChannelPrivate,
} from "@mutualzz/client";
import { ChannelPermissionOverwrite } from "./ChannelPermissionOverwrite";
import { BitField, channelFlags, type ChannelFlags } from "@mutualzz/bitfield";
import { REST } from "@stores/REST.store";
import type { User } from "./User";
import type { Message } from "./Message";

export interface ThreadState {
  ownerId: Snowflake | null;
  starterMessageId: Snowflake | null;
  archived: boolean;
  archivedAt: Date | null;
  autoArchiveMinutes: number;
  locked: boolean;
  invitable: boolean;
  messageCount: number;
  memberCount: number;
  lastActivityAt: Date;
  appliedTagIds: Snowflake[];
  joined: boolean;
}

const toThreadState = (
  metadata: APIThreadMetadata,
  previous: ThreadState | null,
): ThreadState => ({
  ownerId: metadata.ownerId ?? null,
  starterMessageId: metadata.starterMessageId ?? null,
  archived: metadata.archived,
  archivedAt: metadata.archivedAt ? new Date(metadata.archivedAt) : null,
  autoArchiveMinutes: metadata.autoArchiveMinutes,
  locked: metadata.locked,
  invitable: metadata.invitable,
  messageCount: metadata.messageCount,
  memberCount: metadata.memberCount,
  lastActivityAt: new Date(metadata.lastActivityAt),
  appliedTagIds: metadata.appliedTagIds ?? previous?.appliedTagIds ?? [],
  joined: metadata.joined ?? previous?.joined ?? false,
});

export class Channel {
  id: Snowflake;
  type: ChannelType;

  icon?: string | null;
  iconEmojiId: Snowflake | null;
  iconEmojiName: string | null;
  name?: string | null;
  topic?: string | null;
  position: number;
  nsfw: boolean;
  rateLimitPerUser: number;
  slowmodeEndsAt = 0;

  createdAt: Date;
  updatedAt: Date;

  flags: BitField<ChannelFlags>;

  messages: MessageStore;

  lastMessageId?: Snowflake | null;

  parentId?: Snowflake | null;
  spaceId?: Snowflake | null;
  recipientIds?: Snowflake[] | null;

  ownerId?: Snowflake | null;
  thread: ThreadState | null = null;
  raw: APIChannel;
  overwrites = observable.array<ChannelPermissionOverwrite>();
  private readonly logger = new Logger({
    tag: "Channel",
  });

  constructor(
    private readonly app: AppStore,
    channel: APIChannel,
  ) {
    this.id = channel.id;
    this.type = channel.type;

    this.name = channel.name;
    this.topic = channel.topic;

    this.parentId = channel.parentId;
    if (channel.parent) this._parent = this.app.channels.add(channel.parent);

    this.spaceId = channel.spaceId;

    if (channel.space) this._space = this.app.spaces.add(channel.space);

    this.lastMessageId = channel.lastMessageId;

    this.position = channel.position;

    this.nsfw = channel.nsfw;
    this.rateLimitPerUser = channel.rateLimitPerUser ?? 0;

    this.flags = BitField.fromString(channelFlags, channel.flags.toString());

    this.icon = channel.icon;
    this.iconEmojiId = channel.iconEmojiId ?? null;
    this.iconEmojiName = channel.iconEmojiName ?? null;

    this.createdAt = new Date(channel.createdAt);
    this.updatedAt = new Date(channel.updatedAt);

    this.raw = channel;

    this.messages = new MessageStore(this.app, this.id);

    if (channel.messages) this.messages.addAll(channel.messages);

    if (channel.lastMessage) {
      this._lastMessage = this.messages.add(channel.lastMessage);
      this.lastMessageId = channel.lastMessage.id;
    }

    this.recipientIds = channel.recipientIds ?? this.recipientIds ?? null;
    if (channel.recipients)
      this._recipients = observable.array(
        this.app.users.addAll(channel.recipients),
      );

    this.ownerId = channel.ownerId;
    if (channel.owner) this._owner = this.app.users.add(channel.owner);

    if (channel.thread) this.thread = toThreadState(channel.thread, null);

    this.overwrites = observable.array(
      (channel.overwrites || []).map(
        (ow) => new ChannelPermissionOverwrite(this.app, ow),
      ),
    );

    makeAutoObservable(this, {}, { autoBind: true });
  }

  _owner: User | null = null;

  get owner() {
    if (!this.ownerId) return null;

    return this.app.users.get(this.ownerId) || this._owner || null;
  }

  _lastMessage: Message | null = null;
  lastMentionMessage: Message | null = null;

  get lastMessage() {
    if (this._lastMessage) return this._lastMessage;

    try {
      const local = Array.from(this.messages.all || []);
      const queued = this.app.queue.get(this.id);

      const combined: (Message | QueuedMessage)[] = [...local, ...queued];

      if (combined.length === 0) return null;

      combined.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      return combined[0] ?? null;
    } catch {
      return null;
    }
  }

  _parent: Channel | null = null;

  get parent(): Channel | null | undefined {
    if (!this.parentId) return null;

    return (
      this.app.channels.get(this.parentId) ||
      this.space?.channels.find((ch) => ch.id === this.parentId) ||
      this._parent
    );
  }

  _space: Space | null = null;

  get space() {
    if (!this.spaceId) return null;

    return this.app.spaces.get(this.spaceId) || this._space;
  }

  _recipients = observable.array<User>();

  get recipients() {
    return this._recipients;
  }

  get hasCustomIcon() {
    return !!this.icon || !!this.iconEmojiId || !!this.iconEmojiName;
  }

  get hasVisibleIcon() {
    return !!this.iconEmoji || !!this.iconUrl;
  }

  get iconEmoji(): APIMessageReactionEmoji | null {
    if (this.iconEmojiId) {
      const expression = this.app.expressions.get(this.iconEmojiId);
      return expression
        ? { type: "expression", expression: expression.toJSON() }
        : null;
    }
    return this.iconEmojiName
      ? { type: "unicode", value: this.iconEmojiName }
      : null;
  }

  get iconUrl() {
    if (!this.icon) return null;
    return Channel.constructIconUrl(
      this.id,
      this.icon.startsWith("a_"),
      this.icon,
    );
  }

  get hasChildren(): boolean {
    return this.app.channels.all.some(
      (candidate) => candidate.parentId === this.id && !candidate.isThread,
    );
  }

  get accessContext(): ChannelAccessContext | null {
    const space = this.space;
    if (!space) return null;

    return {
      spaceId: space.id,
      roles: space.roles.all.map((role) => ({
        id: role.id,
        allow: role.allow.bits,
        deny: role.deny.bits,
      })),
      parentDrafts: this.parent
        ? buildOverwriteDraftMap(this.parent.overwrites)
        : null,
    };
  }

  get isPrivate() {
    const context = this.accessContext;
    if (!context || this.isThread || !this.space?.roles.everyone) return false;
    return isChannelPrivate(buildOverwriteDraftMap(this.overwrites), context);
  }

  get isThread() {
    return (
      this.type === ChannelType.PublicThread ||
      this.type === ChannelType.PrivateThread
    );
  }

  get isForum() {
    return this.type === ChannelType.Forum;
  }

  get isForumPost() {
    return this.isThread && !!this.parent?.isForum;
  }

  get isPinnedPost() {
    return this.isForumPost && this.flags.has("Pinned");
  }

  get requiresTag() {
    return this.isForum && this.flags.has("RequireTag");
  }

  get isPrivateThread() {
    return this.type === ChannelType.PrivateThread;
  }

  get threadArchived() {
    return this.thread?.archived ?? false;
  }

  get threadLocked() {
    return this.thread?.locked ?? false;
  }

  get threadJoined() {
    return this.thread?.joined ?? false;
  }

  get isThreadOwner() {
    return (
      !!this.thread?.ownerId && this.thread.ownerId === this.app.account?.id
    );
  }

  applyThread(metadata: APIThreadMetadata) {
    this.thread = toThreadState(metadata, this.thread);
    this.space?.members.me?.invalidateChannelPermCache?.();
  }

  setThreadJoined(joined: boolean) {
    if (!this.thread) return;
    this.thread.joined = joined;
    this.space?.members.me?.invalidateChannelPermCache?.();
  }

  setThreadMemberCount(memberCount: number) {
    if (this.thread) this.thread.memberCount = memberCount;
  }

  noteThreadMessage(createdAt: Date) {
    if (!this.thread) return;
    this.thread.messageCount += 1;
    this.thread.lastActivityAt = createdAt;
    this.thread.archived = false;
  }

  noteThreadMessageDeleted() {
    if (this.thread && this.thread.messageCount > 0)
      this.thread.messageCount -= 1;
  }

  get hasParent(): boolean {
    return !!this.raw.parentId;
  }

  startSlowmode(seconds = this.rateLimitPerUser) {
    this.slowmodeEndsAt = seconds > 0 ? Date.now() + seconds * 1000 : 0;
  }

  clearSlowmode() {
    this.slowmodeEndsAt = 0;
  }

  get isNsfw() {
    return this.nsfw || this.space?.nsfw === true;
  }

  get nsfwLockedByStaff() {
    return this.nsfw && this.flags.has("NsfwLocked");
  }

  get isNsfwLocked() {
    return this.isNsfw && !this.app.settings?.nsfwEnabled;
  }

  get isDM() {
    return this.type === ChannelType.DM;
  }

  get isGroupDM() {
    return this.type === ChannelType.GroupDM;
  }

  get canUseCommands() {
    if (this.isDM || this.isGroupDM)
      return !this.dmRecipients.some((user) => user.flags.has("System"));

    return !!this.space?.members.me?.canUseBotCommands(this);
  }

  get isTextChannel() {
    return this.type === ChannelType.Text;
  }

  get isVoiceChannel() {
    return this.type === ChannelType.Voice;
  }

  get isCategory() {
    return this.type === ChannelType.Category;
  }

  get dmRecipients() {
    const ids = this.recipientIds ?? [];
    if (!ids.length) return [];

    const meId = this.app.account?.id;

    const filteredIds = ids.filter((id) => id !== meId);

    const fromStore = filteredIds
      .map((id) => this.app.users.get(id))
      .filter((u): u is NonNullable<typeof u> => !!u);

    if (fromStore.length) return fromStore;

    return this._recipients.filter((u) => u.id !== meId);
  }

  get dmRecipientsList() {
    const ids = this.recipientIds ?? [];
    if (!ids.length) return [];

    const fromStore = ids
      .map((id) => this.app.users.get(id))
      .filter((u) => !!u);

    if (fromStore.length) return fromStore;

    return this._recipients;
  }

  get dmRecipient() {
    return this.type === ChannelType.DM ? this.dmRecipients[0] : undefined;
  }

  get searchableName(): string | null {
    if (this.type === ChannelType.DM)
      return this.dmRecipient?.displayName ?? null;
    if (this.name) return this.name;

    const names = this.dmRecipientsList
      .map((user) => user.displayName)
      .filter(Boolean);
    return names.length ? names.join(", ") : null;
  }

  get canRedirect() {
    return !this.isCategory && !this.isThread;
  }

  get voiceStates() {
    return this.app.voiceStates.getAllByChannel(this.id);
  }

  static constructIconUrl(
    channelId: Snowflake,
    animated = false,
    hash?: string | null,
    size: Sizes = 128,
    format: ChannelIconFormat = ImageFormat.WebP,
  ) {
    if (!hash) return null;
    return REST.makeCDNUrl(
      CDNRoutes.channelIcon(channelId, hash, format, size, animated),
    );
  }

  addRecipient(user: User) {
    if (!this._recipients.some((recipient) => recipient.id === user.id))
      this._recipients.push(user);
    if (this.recipientIds?.length && !this.recipientIds.includes(user.id))
      this.recipientIds = [...this.recipientIds, user.id];
  }

  removeRecipient(userId: Snowflake) {
    const idx = this._recipients.findIndex((r) => r.id === userId);
    if (idx !== -1) this._recipients.splice(idx, 1);
    this.recipientIds =
      this.recipientIds?.filter((id) => id !== userId) ?? null;
  }

  close() {
    return this.app.channels.closeDM(this.id);
  }

  update(channel: APIChannel) {
    if (
      channel &&
      typeof channel === "object" &&
      ("initiatorId" in channel ||
        "ringing" in channel ||
        "accepted" in channel ||
        "soloTimeoutMs" in channel)
    ) {
      return;
    }

    if (channel.type !== undefined && channel.type !== null) {
      this.type = channel.type;
    }
    if (channel.name !== undefined) this.name = channel.name;
    if (channel.topic !== undefined) this.topic = channel.topic;
    if (channel.position !== undefined) this.position = channel.position;
    if (channel.nsfw !== undefined) this.nsfw = channel.nsfw;
    if (channel.rateLimitPerUser !== undefined)
      this.rateLimitPerUser = channel.rateLimitPerUser;

    this.parentId = channel.parentId ?? null;
    this._parent = channel.parent
      ? this.app.channels.add(channel.parent)
      : null;

    this.spaceId = channel.spaceId ?? null;
    this._space = channel.space
      ? this.app.spaces.add(channel.space)
      : (this.space ?? null);

    this.icon = channel.icon ?? null;
    this.iconEmojiId = channel.iconEmojiId ?? null;
    this.iconEmojiName = channel.iconEmojiName ?? null;

    this.recipientIds = channel.recipientIds ?? this.recipientIds ?? null;
    if (channel.recipients)
      this._recipients.replace(this.app.users.addAll(channel.recipients));

    if (channel.ownerId !== undefined) this.ownerId = channel.ownerId;

    this.overwrites = observable.array(
      (channel.overwrites || []).map(
        (ow) => new ChannelPermissionOverwrite(this.app, ow),
      ),
    );

    if (channel.flags != null) {
      this.flags = BitField.fromString(channelFlags, channel.flags.toString());
    }

    if (channel.createdAt != null) {
      this.createdAt = new Date(channel.createdAt);
    }
    if (channel.updatedAt != null) {
      this.updatedAt = new Date(channel.updatedAt);
    }

    this.raw = channel;

    if (channel.lastMessageId !== undefined) {
      this.lastMessageId = channel.lastMessageId;
    }

    if (channel.lastMessage !== undefined) {
      this._lastMessage = channel.lastMessage
        ? this.messages.add(channel.lastMessage)
        : null;
      if (channel.lastMessage) {
        this.lastMessageId = channel.lastMessage.id;
      }
    }

    if (channel.thread)
      this.thread = toThreadState(channel.thread, this.thread);

    this.space?.members.me?.invalidateChannelPermCache?.();
  }

  setParent(channel: Channel | null) {
    this.parentId = channel?.id || null;
    this.space?.members.me?.invalidateChannelPermCache?.();
  }

  resetMessages() {
    this.messages.clear();
    if (this._lastMessage && this._lastMessage.id !== this.lastMessageId) {
      this._lastMessage = null;
    }
  }

  setLastMentionMessage(message: Message) {
    this.lastMentionMessage = message;
  }

  updateLastMessage(message: Message) {
    if (
      this._lastMessage &&
      BigInt(message.id) <= BigInt(this._lastMessage.id)
    ) {
      return;
    }

    this._lastMessage = message;
    this.lastMessageId = message.id;
  }

  async sendMessage(
    data:
      | {
          content: string;
          nonce: string;
          expressionIds?: string[];
          repliedToId?: string;
          mentionReply?: boolean;
          sharedPostId?: string;
          codedLinks?: { type: 0 | 1; code: string }[];
        }
      | FormData,
    msg?: QueuedMessage,
  ) {
    try {
      const result =
        data instanceof FormData
          ? await this.app.rest.postFormData<APIMessage>(
              `/channels/${this.id}/messages`,
              data,
              undefined,
              undefined,
              msg,
            )
          : await this.app.rest.post<
              APIMessage,
              {
                content: string;
                nonce: string;
                expressionIds?: string[];
                repliedToId?: string;
                mentionReply?: boolean;
                sharedPostId?: string;
                codedLinks?: { type: 0 | 1; code: string }[];
              }
            >(`/channels/${this.id}/messages`, data);

      this.app.queue.commitSentMessage(result);
      if (this.spaceId)
        markChatGuideTodosDone(this.app.queryClient, this.spaceId, this.id);
      return result;
    } catch (err) {
      this.logger.error(err);
      throw err;
    }
  }

  delete(parentOnly: boolean) {
    return this.app.rest.delete<{
      spaceId?: string;
      channelId: string;
    }>(`/channels/${this.id}`, {
      parentOnly,
      spaceId: this.raw.spaceId ?? undefined,
    });
  }

  toJSON() {
    return this.raw;
  }
}
