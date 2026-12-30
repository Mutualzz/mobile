import type {
  APICodedLink,
  APIMessage,
  APIAttachment,
  APIComponentRow,
  APIMessageEmbed,
  APIMessageInteraction,
  APIMessageMention,
  APIMessageThreadSummary,
  APIMessageReaction,
  APIMessageReactionEmoji,
  APIMessageReactionEvent,
  APIMessageReactionRemoveAllEvent,
  APIMessageReactionRemoveEmojiEvent,
  APIMessageReactionRemoveEvent,
  APIUser,
  Snowflake,
} from "@mutualzz/types";
import { getInstallingUserId, MessageType } from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import { isLoadedRelation } from "@utils/apiRelations";
import { action, computed, makeObservable, observable } from "mobx";
import { type Expression } from "./Expression";
import { MessageBase, messageBaseMobxAnnotations } from "./MessageBase";
import type { QueuedMessage, QueuedMessageData } from "./QueuedMessage";
import {
  applyReactionAdd,
  applyReactionRemove,
  applyReactionRemoveEmoji,
  reactionEmojiToBody,
  reactionEmojisMatch,
} from "@mutualzz/client";
import { BitField, messageFlags, type MessageFlags } from "@mutualzz/bitfield";

export type MessageLike = Message | QueuedMessage;
export type MessageLikeData = APIMessage | QueuedMessageData;

export type CommandState =
  | { status: "sending" }
  | { status: "thinking" }
  | { status: "failed"; error?: string };

export class Message extends MessageBase {
  updatedAt?: Date | null;

  nonce?: Snowflake | null;
  embeds: APIMessageEmbed[];
  codedLinks: APICodedLink[];
  attachments: APIAttachment[];
  expressions = observable.array<Expression>();
  reactions: APIMessageReaction[] = [];
  mentions: APIMessageMention[];
  threadSummary: APIMessageThreadSummary | null;
  components: APIComponentRow[];
  interaction: APIMessageInteraction | null;
  installingUserId: string | null;
  commandState: CommandState | null = null;

  edited: boolean;
  pinned: boolean;
  flags: BitField<MessageFlags>;

  editing = false;

  constructor(app: AppStore, data: APIMessage) {
    super(app, data);

    this._author = this._author ?? null;
    this._space = this._space ?? null;
    this._channel = this._channel ?? null;

    this.updatedAt = data.updatedAt ? new Date(data.updatedAt) : null;
    this.nonce = data.nonce;
    this.edited = data.edited ?? false;
    this.pinned = data.pinned ?? false;
    this.embeds = data.embeds ?? [];
    this.threadSummary = data.thread ?? null;
    this.components = data.components ?? [];
    this.interaction = data.interaction ?? null;
    this.installingUserId = getInstallingUserId(
      data.authorizingIntegrationOwners,
    );
    this.codedLinks = data.codedLinks ?? [];
    this.attachments = data.attachments ?? [];
    this.expressions = observable.array<Expression>(
      this.app.expressions.addAll(data.expressions ?? []),
    );
    this.reactions = data.reactions ?? [];
    this.mentions = data.mentions ?? [];
    this.flags = BitField.fromString(messageFlags, String(data.flags ?? 0));

    if (isLoadedRelation(data.repliedTo)) {
      this._repliedTo =
        this.channel?.messages.get(data.repliedTo.id) ??
        new Message(this.app, data.repliedTo);
    }

    makeObservable<Message, "_author" | "_space" | "_channel" | "_repliedTo">(
      this,
      {
        ...messageBaseMobxAnnotations,
        updatedAt: observable,
        nonce: observable,
        embeds: observable.shallow,
        codedLinks: observable.shallow,
        attachments: observable.shallow,
        expressions: observable,
        reactions: observable.shallow,
        mentions: observable.ref,
        threadSummary: observable.ref,
        components: observable.ref,
        interaction: observable.ref,
        commandState: observable.ref,
        setCommandState: action.bound,
        isEphemeral: computed,
        edited: observable,
        pinned: observable,
        editing: observable,
        update: action.bound,
        setEditing: action.bound,
        setPinned: action.bound,
        isMine: computed,
        member: computed,
        isFromMyApp: computed,
        canDelete: computed,
        canReact: computed,
        canPin: computed,
        setReactions: action.bound,
        handleReactionAdd: action.bound,
        handleReactionRemove: action.bound,
        handleReactionRemoveEmoji: action.bound,
        handleReactionRemoveAll: action.bound,
        toggleReaction: action.bound,
      },
    );
  }

  update(message: APIMessage) {
    this.id = message.id;
    this.channelId = message.channelId;

    if (isLoadedRelation(message.channel)) {
      this._channel = this.app.channels.add(message.channel);
    }

    this.spaceId = message.spaceId ?? null;
    if (isLoadedRelation(message.space)) {
      this._space = this.app.spaces.add(message.space);
    }

    this.content = message.content;
    this.nonce = message.nonce ?? null;
    this.embeds = message.embeds ?? this.embeds ?? [];
    this.threadSummary = message.thread ?? this.threadSummary;
    this.components = message.components ?? this.components;
    this.interaction = message.interaction ?? this.interaction;
    this.codedLinks = message.codedLinks ?? this.codedLinks ?? [];
    this.attachments = message.attachments ?? this.attachments ?? [];
    this.expressions = observable.array<Expression>(
      this.app.expressions.addAll(
        message.expressions ??
          this.expressions.map((exp) => exp.toJSON()) ??
          [],
      ),
    );
    this.reactions = message.reactions ?? this.reactions;
    this.mentions = message.mentions ?? this.mentions;

    this.createdAt = new Date(message.createdAt);
    this.updatedAt = message.updatedAt ? new Date(message.updatedAt) : null;

    this.edited = message.edited ?? this.edited;
    this.pinned = message.pinned ?? this.pinned;
    this.type = message.type;
    this.repliedToId = message.repliedToId ?? null;
    if (isLoadedRelation(message.repliedTo)) {
      this._repliedTo =
        this.channel?.messages.get(message.repliedTo.id) ??
        new Message(this.app, message.repliedTo);
    }
  }

  setEditing(value: boolean) {
    if (value) {
      this.channel?.messages.all.forEach((message: Message) => {
        if (message.id !== this.id && message.editing)
          message.setEditing(false);
      });
    }
    this.editing = value;
  }

  get member() {
    if (!this.authorId) return undefined;
    return this.space?.members.get(this.authorId);
  }

  get isEphemeral() {
    return this.flags.has("Ephemeral");
  }

  setCommandState(commandState: CommandState) {
    this.commandState = commandState;
  }

  get isMine() {
    return this.authorId === this.app.account?.id;
  }

  get isFromMyApp() {
    return (
      !this.isEphemeral &&
      !!this.installingUserId &&
      this.installingUserId === this.app.account?.id
    );
  }

  get canDelete() {
    return (
      (this.isMine &&
        this.type !== MessageType.MemberJoin &&
        this.type !== MessageType.AutoModAlert) ||
      this.isFromMyApp ||
      !!this.space?.members.me?.hasPermission("ManageMessages", this.channel)
    );
  }

  get canReact() {
    return (
      !this.isEphemeral &&
      (!this.space ||
        !!this.space.members.me?.hasPermission("AddReactions", this.channel))
    );
  }

  get canPin() {
    return (
      !this.isEphemeral &&
      (!this.space ||
        !!this.space.members.me?.hasPermission("PinMessages", this.channel))
    );
  }

  setPinned(pinned: boolean) {
    this.pinned = pinned;
  }

  async togglePinned() {
    const route = `channels/${this.channelId}/messages/${this.id}/pin`;
    const nextPinned = !this.pinned;

    if (nextPinned) await this.app.rest.put(route, {});
    else await this.app.rest.delete(route);

    this.setPinned(nextPinned);
    void this.app.queryClient.invalidateQueries({
      queryKey: ["channel-pins", this.channelId],
    });
  }

  fetchReactionUsers(emoji: APIMessageReactionEmoji, limit: number) {
    const emojiQuery =
      emoji.type === "unicode"
        ? { type: "unicode", value: emoji.value }
        : { type: "expression", id: emoji.expression.id };

    return this.app.rest.get<APIUser[]>(
      `/channels/${this.channelId}/messages/${this.id}/reactions`,
      { ...emojiQuery, limit },
    );
  }

  setReactions(reactions: APIMessageReaction[]) {
    this.reactions = reactions;
  }

  handleReactionAdd(payload: APIMessageReactionEvent) {
    this.setReactions(
      applyReactionAdd(this.reactions, payload, this.app.account?.id),
    );
  }

  handleReactionRemove(payload: APIMessageReactionRemoveEvent) {
    this.setReactions(
      applyReactionRemove(this.reactions, payload, this.app.account?.id),
    );
  }

  handleReactionRemoveEmoji(payload: APIMessageReactionRemoveEmojiEvent) {
    this.setReactions(applyReactionRemoveEmoji(this.reactions, payload));
  }

  handleReactionRemoveAll(_payload: APIMessageReactionRemoveAllEvent) {
    this.setReactions([]);
  }

  async toggleReaction(emoji: APIMessageReactionEmoji) {
    const path = `/channels/${this.channelId}/messages/${this.id}/reactions/@me`;
    const body = reactionEmojiToBody(emoji);
    const existing = this.reactions.find((reaction) =>
      reactionEmojisMatch(reaction.emoji, emoji),
    );
    const previous = this.reactions;

    if (existing?.me) {
      this.handleReactionRemove({
        channelId: this.channelId!,
        messageId: this.id,
        userId: this.app.account!.id,
        emoji,
      });

      try {
        await this.app.rest.delete(path, {}, body);
      } catch {
        this.setReactions(previous);
        throw new Error("Failed to remove reaction");
      }

      return;
    }

    this.handleReactionAdd({
      channelId: this.channelId!,
      messageId: this.id,
      userId: this.app.account!.id,
      emoji,
    });

    try {
      await this.app.rest.put(path, body);
    } catch {
      this.setReactions(previous);
      throw new Error("Failed to add reaction");
    }
  }

  async edit(content: string) {
    const updated = await this.app.rest.patch<APIMessage, { content: string }>(
      `/channels/${this.channelId}/messages/${this.id}`,
      { content },
    );

    if (!content.trim()) {
      this.channel?.messages.remove(this.id);
      this.setEditing(false);
      return updated;
    }

    this.update(updated);
    this.setEditing(false);
    return updated;
  }

  async delete() {
    return this.app.rest.delete(
      `/channels/${this.channelId}/messages/${this.id}`,
    );
  }

  dismiss() {
    this.channel?.messages.remove(this.id);
  }
}
