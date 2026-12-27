import type {
  APIExpression,
  APIUser,
  MessageType,
  Snowflake,
} from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import { formatRestError, isAutoModBlockError } from "@mutualzz/client";
import { action, makeObservable, observable } from "mobx";
import type { Expression } from "./Expression";
import { MessageBase, messageBaseMobxAnnotations } from "./MessageBase";
import i18n from "../../i18n";
import { type Message } from "./Message";

export enum QueuedMessageStatus {
  Sending = "sending",
  Failed = "failed",
}

export interface QueuedMessageAttachment {
  uri: string;
  type: string;
  name: string;
  size?: number;
  spoiler?: boolean;
}

export interface QueuedMessageData {
  id: Snowflake;
  channelId: Snowflake;
  spaceId?: Snowflake | null;
  content: string;
  type: MessageType;
  createdAt: string;
  authorId: Snowflake;
  author?: APIUser;
  expressionIds?: Snowflake[];
  expressions?: APIExpression[];
  repliedToId?: Snowflake | null;
  repliedTo?: Message | null;
  mentionReply?: boolean;
  attachments?: QueuedMessageAttachment[];
}

export class QueuedMessage extends MessageBase {
  progress = 0;
  status: QueuedMessageStatus;
  error?: string;
  expressions = observable.array<Expression>();
  mentionReply = true;
  readonly attachments: QueuedMessageAttachment[];

  abortCallback?: () => void;

  constructor(app: AppStore, data: QueuedMessageData) {
    super(app, data);

    this._author = this._author ?? null;
    this._space = this._space ?? null;
    this._channel = this._channel ?? null;

    this.id = data.id;
    this.channelId = data.channelId;
    this.spaceId = data.spaceId ?? null;
    this.status = QueuedMessageStatus.Sending;
    this.error = undefined;
    this.abortCallback = undefined;
    this.mentionReply = data.mentionReply ?? true;
    this.attachments = data.attachments ?? [];
    this._repliedTo = data.repliedTo ?? null;
    this.expressions = observable.array<Expression>(
      data.expressions ? app.expressions.addAll(data.expressions) : [],
    );

    makeObservable<
      QueuedMessage,
      "_author" | "_space" | "_channel" | "_repliedTo"
    >(this, {
      ...messageBaseMobxAnnotations,
      progress: observable,
      status: observable,
      error: observable,
      expressions: observable,
      mentionReply: observable,
      abortCallback: observable.ref,
      updateProgress: action.bound,
      setAbortCallback: action.bound,
      abort: action.bound,
      fail: action.bound,
      retry: action.bound,
    });
  }

  updateProgress(e: ProgressEvent) {
    this.progress = Math.round((e.loaded / e.total) * 100);
  }

  setAbortCallback(cb: () => void) {
    this.abortCallback = cb;
  }

  abort() {
    if (this.abortCallback) {
      this.abortCallback();
    }
  }

  fail(error: string) {
    this.error = error;
    this.status = QueuedMessageStatus.Failed;
  }

  buildRequestBody() {
    const content = this.content ?? "";
    const expressionIds = this.expressions.map((expression) => expression.id);

    if (this.attachments.length > 0) {
      const formData = new FormData();
      if (content) formData.append("content", content);
      formData.append("nonce", String(this.id));
      expressionIds.forEach((expressionId) =>
        formData.append("expressionIds[]", String(expressionId)),
      );
      if (this.repliedToId) {
        formData.append("repliedToId", this.repliedToId);
        formData.append("mentionReply", String(this.mentionReply));
      }
      this.attachments.forEach((attachment) => {
        formData.append("attachments", {
          uri: attachment.uri,
          type: attachment.type,
          name: attachment.name,
        } as unknown as Blob);
        formData.append(
          "attachmentSpoilers[]",
          String(attachment.spoiler ?? false),
        );
      });
      return formData;
    }

    return {
      content,
      nonce: this.id,
      ...(expressionIds.length ? { expressionIds } : {}),
      ...(this.repliedToId
        ? {
            repliedToId: this.repliedToId,
            mentionReply: this.mentionReply,
          }
        : {}),
    };
  }

  async retry() {
    const channel = this.channel;
    if (!channel) return;

    this.status = QueuedMessageStatus.Sending;
    this.error = undefined;
    this.progress = 0;

    try {
      await channel.sendMessage(this.buildRequestBody(), this);
    } catch (e) {
      if (isAutoModBlockError(e)) {
        this.delete();
        return;
      }
      this.fail(formatRestError(e, i18n.t("errors.unknown", { ns: "common" })));
    }
  }

  delete() {
    this.app.queue.remove(this.id);
    return null;
  }
}
