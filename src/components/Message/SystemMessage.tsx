import { missingAuthorKey } from "@utils/missingAuthor";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { UserAvatar } from "@components/User/UserAvatar";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import {
  Message as MessageObject,
  type MessageLike,
} from "@stores/objects/Message";
import {
  formatRestError,
  getRetryAfterSeconds,
  isAutoModAlertMessage,
  isAutoModNotice,
  isCallNoticeMessage,
  isChannelPinnedMessage,
  isMemberJoinMessage,
  memberJoinLineIndex,
  Snowflake,
} from "@mutualzz/client";
import { hasSystemChannelFlag } from "@mutualzz/bitfield";
import { MessageType } from "@mutualzz/types";
import { observer } from "mobx-react-lite";
import {
  ArrowRightIcon,
  EyeIcon,
  PhoneSlashIcon,
  PushPinIcon,
} from "phosphor-react-native";
import { Button } from "@components/Button";
import { Twemoji } from "@components/emojis/Twemoji";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useTranslation } from "react-i18next";
import { MessageAuthor } from "./MessageAuthor";
import {
  MessageBase,
  MessageContent,
  MessageContentText,
  MessageInfo,
} from "./MessageBase";
import { MessageEmbed } from "./MessageEmbed";
import { AutoModAlert, AutoModNotice } from "./AutoModMessage";
import { useMessageActions } from "./MessageActionsPage";
import { Pressable } from "react-native";
import { useAppStore } from "@hooks/useStores";
import type { ReactNode } from "react";

interface Props {
  message: MessageLike;
}

const NAME_TOKEN = "\u2063name\u2063";
const WAVE_EMOJI = "👋";
const WAVE_EMOJI_SIZE = 18;

export const SystemMessage = observer(({ message }: Props) => {
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const openMessageActions = useMessageActions();
  const openProfile = useOpenUserProfile();
  const ephemeralMessage =
    message instanceof MessageObject && message.flags.has("Ephemeral")
      ? message
      : null;

  const me = message.space?.members.me;
  const canDeleteNotice =
    message instanceof MessageObject &&
    !ephemeralMessage &&
    ((isChannelPinnedMessage(message) &&
      message.author?.id === app.account?.id) ||
      !!me?.hasPermission("ManageMessages", message.channel));

  const withDeleteAction = (content: ReactNode) =>
    canDeleteNotice ? (
      <Pressable
        onLongPress={() => openMessageActions(message)}
        delayLongPress={350}
      >
        {content}
      </Pressable>
    ) : (
      content
    );

  if (isAutoModAlertMessage(message))
    return withDeleteAction(<AutoModAlert message={message} />);

  if (isAutoModNotice(message)) return <AutoModNotice message={message} />;

  if (isCallNoticeMessage(message)) {
    return withDeleteAction(
      <MessageBase header system>
        <MessageInfo>
          <PhoneSlashIcon
            size={18}
            color={theme.typography.colors.primary}
            weight="fill"
          />
        </MessageInfo>
        <MessageContent>
          <Typography level="body-sm" textColor="secondary">
            {message.content}
          </Typography>
        </MessageContent>
      </MessageBase>,
    );
  }

  if (isChannelPinnedMessage(message)) {
    const name =
      message.member?.displayName ??
      message.author?.displayName ??
      message.author?.username ??
      t(missingAuthorKey(message));

    return (
      <Pressable
        disabled={!canDeleteNotice}
        onLongPress={() => {
          if (canDeleteNotice) openMessageActions(message);
        }}
        delayLongPress={350}
      >
        <MessageBase header system>
          <MessageInfo>
            <PushPinIcon
              size={18}
              color={theme.typography.colors.primary}
              weight="fill"
            />
          </MessageInfo>
          <MessageContent>
            <Typography level="body-sm" textColor="secondary">
              {t("system.pinnedMessage", { name })}
            </Typography>
          </MessageContent>
        </MessageBase>
      </Pressable>
    );
  }

  if (isMemberJoinMessage(message)) {
    const author = message.author;
    const space = message.space;
    const channel = message.channel;
    const name =
      message.member?.displayName ??
      author?.displayName ??
      author?.username ??
      t(missingAuthorKey(message));
    const [beforeName, afterName = ""] = t(
      `system.memberJoin.lines.${memberJoinLineIndex(message.id)}`,
      { name: NAME_TOKEN },
    ).split(NAME_TOKEN);

    const canWave =
      message instanceof MessageObject &&
      !!author &&
      author.id !== app.account?.id &&
      !!space &&
      !hasSystemChannelFlag(
        space.systemChannelFlags,
        "SuppressJoinNotificationReplies",
      ) &&
      !!me?.canSendMessages(channel);

    const wave = async () => {
      if (!(message instanceof MessageObject) || !channel || !app.account)
        return;

      const account = app.account.raw;
      const queued = app.queue.add({
        id: Snowflake.generate(),
        content: WAVE_EMOJI,
        author: account,
        authorId: account.id,
        channelId: channel.id,
        spaceId: channel.space?.id ?? null,
        createdAt: new Date().toISOString(),
        type: MessageType.Reply,
        repliedToId: message.id,
        repliedTo: message,
        mentionReply: true,
      });

      try {
        await channel.sendMessage(queued.buildRequestBody(), queued);
      } catch (error) {
        const retryAfterSeconds = getRetryAfterSeconds(error);
        if (retryAfterSeconds) channel.startSlowmode(retryAfterSeconds);
        queued.fail(formatRestError(error, t("unknownError")));
      }
    };

    return (
      <Pressable
        disabled={!canDeleteNotice}
        onLongPress={() => {
          if (canDeleteNotice) openMessageActions(message);
        }}
        delayLongPress={350}
      >
        <MessageBase header system>
          <MessageInfo>
            <ArrowRightIcon
              size={18}
              color={theme.colors.success}
              weight="bold"
            />
          </MessageInfo>
          <MessageContent>
            <Typography level="body-sm" textColor="secondary">
              {beforeName}
              <Typography
                level="body-sm"
                weight={700}
                textColor="primary"
                onPress={author ? () => openProfile(author) : undefined}
                accessibilityRole={author ? "link" : undefined}
              >
                {name}
              </Typography>
              {afterName}
            </Typography>
            {canWave && (
              <Box pt={1} style={{ flexDirection: "row" }}>
                <Button
                  size="sm"
                  variant="soft"
                  color="neutral"
                  startDecorator={
                    <Twemoji value={WAVE_EMOJI} size={WAVE_EMOJI_SIZE} />
                  }
                  onPress={() => void wave()}
                >
                  {t("system.memberJoin.wave", { name })}
                </Button>
              </Box>
            )}
          </MessageContent>
        </MessageBase>
      </Pressable>
    );
  }

  return withDeleteAction(
    <MessageBase header system highlight={!!ephemeralMessage}>
      <MessageInfo>
        <UserAvatar user={message.author} member={message.member} size="lg" />
      </MessageInfo>
      <MessageContent>
        <MessageAuthor message={message} />
        {message.content && (
          <MessageContentText>
            <MarkdownRenderer
              variant="plain"
              textColor="primary"
              spaceId={message.spaceId}
              value={message.content}
            />
          </MessageContentText>
        )}
        {"embeds" in message && message.embeds.length > 0 && (
          <Box
            style={{
              paddingBottom: 4,
            }}
          >
            {message.embeds.map((embed, index) => (
              <MessageEmbed key={index} embed={embed} />
            ))}
          </Box>
        )}
        {ephemeralMessage && (
          <Box style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <EyeIcon size={14} color={theme.typography.colors.secondary} />
            <Typography level="label-xs" textColor="secondary">
              {t("system.ephemeralOnlyYou")}
            </Typography>
            <Pressable
              onPress={() => ephemeralMessage.dismiss()}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Typography level="label-xs" textColor="accent">
                {t("system.dismissMessage")}
              </Typography>
            </Pressable>
          </Box>
        )}
      </MessageContent>
    </MessageBase>,
  );
});
