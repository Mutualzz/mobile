import { missingAuthorKey } from "@utils/missingAuthor";
import { Button } from "@components/Button";
import { ChannelName } from "@components/Channel/ChannelName";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { Paper } from "@components/Paper";
import { MemberTimeoutPage } from "@components/SpaceSettings/MemberTimeoutPage";
import { UserAvatar } from "@components/User/UserAvatar";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { AUTOMOD_TIMEOUT_OPTIONS, autoModAlertOf } from "@mutualzz/client";
import { AutoModTriggerType } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import {
  Message as MessageObject,
  type MessageLike,
} from "@stores/objects/Message";
import { observer } from "mobx-react-lite";
import { EyeIcon, ShieldWarningIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import {
  MessageBase,
  MessageContent,
  MessageContentText,
  MessageInfo,
} from "./MessageBase";

interface Props {
  message: MessageLike;
}

const CHANNEL_TOKEN = "\u2063channel\u2063";
const SPAM_CHECK_KEYS = [
  "repeatedMessages",
  "linkFloods",
  "mentionRaids",
  "fastFlooding",
];

export const AutoModNotice = observer(({ message }: Props) => {
  const { theme } = useTheme();
  const { t } = useTranslation("chat");

  return (
    <MessageBase header system highlight>
      <MessageInfo>
        <ShieldWarningIcon
          size={18}
          color={theme.colors.danger}
          weight="fill"
        />
      </MessageInfo>
      <MessageContent>
        <Typography level="body-sm" weight={700}>
          {t("system.automod.blockedTitle")}
        </Typography>
        {message.content ? (
          <Typography level="body-sm" textColor="secondary">
            {message.content}
          </Typography>
        ) : null}
        <Box pt={0.5} flexDirection="row" alignItems="center" gap={1.5}>
          <EyeIcon size={14} color={theme.typography.colors.secondary} />
          <Typography level="label-xs" textColor="secondary">
            {t("system.ephemeralOnlyYou")}
          </Typography>
          {message instanceof MessageObject && (
            <Pressable
              onPress={() => message.dismiss()}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Typography level="label-xs" textColor="accent">
                {t("system.dismissMessage")}
              </Typography>
            </Pressable>
          )}
        </Box>
      </MessageContent>
    </MessageBase>
  );
});

export const AutoModAlert = observer(({ message }: Props) => {
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { t: tSpace } = useTranslation("space");
  const app = useAppStore();
  const { show } = useSheet();
  const openProfile = useOpenUserProfile();
  const alert = "embeds" in message ? autoModAlertOf(message) : null;
  if (!alert) return null;

  const space = message.space;
  const author = message.author;
  const member =
    message.member ?? (author ? space?.members.get(author.id) : undefined);
  const me = space?.members.me;
  const canTimeout =
    !!member &&
    !!me &&
    member.userId !== app.account?.id &&
    me.hasPermission("ModerateMembers");

  const alertChannel = alert.channelId
    ? app.channels.get(alert.channelId)
    : undefined;

  const authorName =
    member?.displayName ??
    author?.displayName ??
    author?.username ??
    t(missingAuthorKey(message));

  const matched =
    alert.triggerType === AutoModTriggerType.Spam &&
    alert.matchedKeyword &&
    SPAM_CHECK_KEYS.includes(alert.matchedKeyword)
      ? tSpace(`automod.editor.spamCheck.${alert.matchedKeyword}.title`)
      : alert.matchedKeyword;

  const timeoutOption = alert.timeoutSeconds
    ? AUTOMOD_TIMEOUT_OPTIONS.find(
        (option) => option.seconds === alert.timeoutSeconds,
      )
    : undefined;

  const renderTitle = () => {
    if (alert.source !== "message")
      return (
        <Typography level="body-sm" textColor="secondary">
          {t(
            alert.blocked
              ? "system.automod.alertBlockedElsewhere"
              : "system.automod.alertFlaggedElsewhere",
            { source: t(`system.automod.sources.${alert.source}`) },
          )}
        </Typography>
      );

    const [beforeChannel, afterChannel = ""] = t(
      alert.blocked
        ? "system.automod.alertBlocked"
        : "system.automod.alertFlagged",
      { channel: CHANNEL_TOKEN },
    ).split(CHANNEL_TOKEN);

    return (
      <Box flexDirection="row" flexWrap="wrap" alignItems="center">
        <Typography level="body-sm" textColor="secondary">
          {beforeChannel}
        </Typography>
        {alertChannel ? (
          <ChannelName
            name={alertChannel.name}
            spaceId={space?.id}
            hash
            level="body-sm"
            textColor="primary"
          />
        ) : (
          <Typography level="body-sm" textColor="secondary">
            {t("unknown")}
          </Typography>
        )}
        {afterChannel ? (
          <Typography level="body-sm" textColor="secondary">
            {afterChannel}
          </Typography>
        ) : null}
      </Box>
    );
  };

  const openTimeout = () => {
    if (!member) return;
    show(<MemberTimeoutPage member={member} />, {
      key: `member-timeout-${member.spaceId}-${member.userId}`,
      title: tSpace("moderation.timeoutTitle", { name: authorName }),
    });
  };

  return (
    <MessageBase header system>
      <MessageInfo>
        <ShieldWarningIcon
          size={18}
          color={alert.blocked ? theme.colors.danger : theme.colors.warning}
          weight="fill"
        />
      </MessageInfo>
      <MessageContent>
        {renderTitle()}
        <Paper
          variant="outlined"
          mt={1}
          p={3}
          gap={2}
          style={{ borderRadius: 10 }}
        >
          {author ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => openProfile(author)}
            >
              <Box flexDirection="row" alignItems="center" gap={2}>
                <UserAvatar user={author} member={member} size="sm" />
                <Typography level="body-sm" weight={700} truncate="single">
                  {authorName}
                </Typography>
              </Box>
            </Pressable>
          ) : null}
          {message.content ? (
            <MessageContentText>
              <MarkdownRenderer
                variant="plain"
                textColor="primary"
                spaceId={message.spaceId}
                value={message.content}
              />
            </MessageContentText>
          ) : null}
          <Box flexDirection="row" flexWrap="wrap" gap={3}>
            <Typography level="label-xs" textColor="secondary">
              {t("system.automod.rule")}: {alert.ruleName}
            </Typography>
            {matched ? (
              <Typography level="label-xs" textColor="secondary">
                {t("system.automod.matched")}: {matched}
              </Typography>
            ) : null}
            {timeoutOption ? (
              <Typography level="label-xs" color="danger" variant="plain">
                {t("system.automod.timedOut", {
                  duration: tSpace(
                    `moderation.timeoutDurations.${timeoutOption.key}`,
                  ),
                })}
              </Typography>
            ) : null}
          </Box>
          <Box flexDirection="row" gap={2}>
            {canTimeout ? (
              <Button
                size="sm"
                variant="soft"
                color="danger"
                onPress={openTimeout}
              >
                {t("system.automod.timeOut")}
              </Button>
            ) : null}
            {author ? (
              <Button
                size="sm"
                variant="soft"
                color="neutral"
                onPress={() => openProfile(author)}
              >
                {t("system.automod.viewProfile")}
              </Button>
            ) : null}
          </Box>
        </Paper>
      </MessageContent>
    </MessageBase>
  );
});
