import { messageFlags } from "@mutualzz/bitfield";
import {
  formatRestError,
  formatSlowmodeCountdown,
  getRetryAfterSeconds,
  Snowflake,
} from "@mutualzz/client";
import {
  isPickedFile,
  type OptionValue,
} from "@components/Commands/commandOptions";
import { toFormFile } from "@components/MessageComponents/botModalAnswers";
import { UPLOAD_QUOTA_QUERY_KEY } from "@hooks/useUploadQuota";
import {
  type APIApplicationCommand,
  type APIMessage,
  type APIUser,
  ApplicationCommandType,
  COMMAND_COOLDOWN_ERROR_PATH,
  type GatewayInteractionDeferredPayload,
  MessageType,
} from "@mutualzz/types";
import { observable, runInAction } from "mobx";
import i18n from "../i18n";
import type { AppStore } from "./App.store";
import type { Channel } from "./objects/Channel";
import type { Message } from "./objects/Message";

const FIRST_ANSWER_MS = 4000;
const DEFERRED_ANSWER_MS = 15 * 60 * 1000;

export interface CommandRun {
  command: APIApplicationCommand;
  subcommand: string[];
  fullName: string;
  label: string;
  bot: APIUser;
  options: { name: string; value: OptionValue | OptionValue[] }[];
  targetId?: string;
}

const toRunBody = ({
  command,
  subcommand,
  options,
  targetId,
}: Pick<CommandRun, "command" | "subcommand" | "options" | "targetId">) => {
  const files = options.flatMap(({ value }) => value).filter(isPickedFile);
  if (files.length === 0)
    return { commandId: command.id, subcommand, options, targetId };

  const toSent = (value: OptionValue) =>
    isPickedFile(value) ? files.indexOf(value) : value;

  const form = new FormData();
  form.append("commandId", command.id);
  form.append("subcommand", JSON.stringify(subcommand));
  form.append(
    "options",
    JSON.stringify(
      options.map(({ name, value }) => ({
        name,
        value: Array.isArray(value) ? value.map(toSent) : toSent(value),
      })),
    ),
  );
  for (const file of files) form.append("attachments", toFormFile(file));
  return form;
};

interface WaitingCommand {
  notice: Message;
  timer: ReturnType<typeof setTimeout>;
}

type EarlyAnswer = "deferred" | "replied";

export class CommandStore {
  private readonly waiting = new Map<string, WaitingCommand>();
  private readonly earlyAnswers = new Map<string, EarlyAnswer>();
  private readonly cooldownEnds = observable.map<string, number>();
  private sendingCount = 0;

  constructor(private readonly app: AppStore) {}

  clear() {
    this.waiting.forEach(({ timer }) => clearTimeout(timer));
    this.waiting.clear();
    this.earlyAnswers.clear();
    runInAction(() => this.cooldownEnds.clear());
  }

  getCooldownEnd(channel: Channel, commandId: string) {
    return (
      this.cooldownEnds.get(`${channel.spaceId ?? channel.id}:${commandId}`) ??
      0
    );
  }

  private setCooldown(channel: Channel, commandId: string, seconds: number) {
    const key = `${channel.spaceId ?? channel.id}:${commandId}`;
    runInAction(() => {
      if (seconds > 0) this.cooldownEnds.set(key, Date.now() + seconds * 1000);
      else this.cooldownEnds.delete(key);
    });
  }

  async run(
    channel: Channel,
    { command, subcommand, fullName, bot, options, targetId }: CommandRun,
  ) {
    const slowmodeApplies =
      channel.rateLimitPerUser > 0 &&
      !channel.space?.members.me?.canBypassSlowmode(channel);

    if (channel.messages.historyWindow) channel.messages.jumpToPresent();
    const notice = this.addNotice(channel, bot.id, {
      author: bot,
      interaction: {
        id: "",
        userId: this.app.account!.id,
        commandName: fullName,
        commandType:
          command.type === ApplicationCommandType.Slash
            ? undefined
            : command.type,
      },
    });
    notice.setCommandState({ status: "sending" });
    this.sendingCount += 1;
    if (slowmodeApplies) channel.startSlowmode();
    this.setCooldown(channel, command.id, command.cooldown);

    const body = toRunBody({ command, subcommand, options, targetId });

    try {
      const { id } = await this.app.interactions.start(
        `/channels/${channel.id}/interactions`,
        body,
      );
      if (body instanceof FormData)
        void this.app.queryClient.invalidateQueries({
          queryKey: UPLOAD_QUOTA_QUERY_KEY,
        });
      this.setCooldown(channel, command.id, command.cooldown);
      this.waitForAnswer(id, notice);
    } catch (error) {
      const cooldownSeconds =
        getRetryAfterSeconds(error, COMMAND_COOLDOWN_ERROR_PATH) ?? 0;
      this.setCooldown(channel, command.id, cooldownSeconds);
      notice.setCommandState({
        status: "failed",
        error: cooldownSeconds
          ? i18n.t("chat:commands.cooldown", {
              time: formatSlowmodeCountdown(cooldownSeconds),
            })
          : formatRestError(error, i18n.t("chat:unknownError")),
      });

      const retryAfterSeconds = getRetryAfterSeconds(error);
      if (retryAfterSeconds) channel.startSlowmode(retryAfterSeconds);
      else if (slowmodeApplies) channel.clearSlowmode();
    } finally {
      this.sendingCount -= 1;
      if (this.sendingCount === 0) this.earlyAnswers.clear();
    }
  }

  showThinking({
    id,
    applicationId,
    channelId,
  }: GatewayInteractionDeferredPayload) {
    const channel = this.app.channels.get(channelId);
    if (!channel || channel.messages.historyWindow) return;

    this.startThinking(id, this.addNotice(channel, applicationId));
  }

  handleDeferred({ id }: GatewayInteractionDeferredPayload) {
    const waiting = this.waiting.get(id);
    if (!waiting) {
      this.rememberEarly(id, "deferred");
      return;
    }
    this.startThinking(id, waiting.notice);
  }

  handleMessage(message: APIMessage) {
    const { interaction } = message;
    if (!interaction || interaction.userId !== this.app.account?.id) return;

    this.handleAnswered(interaction.id);
  }

  handleAnswered(id: string) {
    const waiting = this.waiting.get(id);
    if (!waiting) {
      this.rememberEarly(id, "replied");
      return;
    }

    clearTimeout(waiting.timer);
    this.waiting.delete(id);
    waiting.notice.dismiss();
  }

  private rememberEarly(id: string, answer: EarlyAnswer) {
    if (this.sendingCount > 0 && this.earlyAnswers.get(id) !== "replied")
      this.earlyAnswers.set(id, answer);
  }

  private waitForAnswer(id: string, notice: Message) {
    const earlyAnswer = this.earlyAnswers.get(id);

    if (earlyAnswer === "replied") notice.dismiss();
    else if (earlyAnswer === "deferred") this.startThinking(id, notice);
    else this.failAfter(id, notice, FIRST_ANSWER_MS);
  }

  private startThinking(id: string, notice: Message) {
    notice.setCommandState({ status: "thinking" });
    this.failAfter(id, notice, DEFERRED_ANSWER_MS);
  }

  private failAfter(id: string, notice: Message, delay: number) {
    clearTimeout(this.waiting.get(id)?.timer);

    const timer = setTimeout(
      () => notice.setCommandState({ status: "failed" }),
      delay,
    );
    this.waiting.set(id, { notice, timer });
  }

  private addNotice(
    channel: Channel,
    botId: string,
    details: Pick<APIMessage, "author" | "interaction"> = {},
  ) {
    const latest = channel.lastMessage?.createdAt.getTime() ?? 0;
    return channel.messages.add({
      id: Snowflake.generate(),
      type: MessageType.Default,
      flags: messageFlags.Ephemeral,
      channelId: channel.id,
      spaceId: channel.spaceId ?? null,
      authorId: botId,
      content: null,
      edited: false,
      createdAt: new Date(Math.max(Date.now(), latest + 1)),
      ...details,
    });
  }
}
