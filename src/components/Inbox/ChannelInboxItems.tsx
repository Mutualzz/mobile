import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { IconButton } from "@components/IconButton";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { ChannelType, ReadStateType } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { AppStore } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";
import type { Message } from "@stores/objects/Message";
import type { QueuedMessage } from "@stores/objects/QueuedMessage";
import { plainMessagePreview } from "@utils/plainMessagePreview";
import { observer } from "mobx-react-lite";
import { CheckIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import {
  ChannelAvatar,
  CountBadge,
  formatInboxTime,
  InboxCard,
  useOpenChannel,
} from "./InboxParts";

const MENTION_REGEX = /<@!?(\d+)>|<@&(\d+)>|@everyone|@here/g;
const PREVIEW_MAX_CHARS = 280;

export async function markChannelsAsRead(app: AppStore, channels: Channel[]) {
  const payload = channels
    .map((channel) => {
      const lastMessage = channel.lastMessage;
      if (!lastMessage || "status" in lastMessage) return null;

      return {
        channelId: channel.id,
        lastMessageId: lastMessage.id,
        type: ReadStateType.Messages,
      };
    })
    .filter((entry) => entry !== null);

  if (!payload.length) return;

  for (const { channelId, lastMessageId } of payload) {
    app.readStates.updateLocal(channelId, lastMessageId);
  }

  await app.readStates.ackBulk(payload);
}

export const MarkAsReadButton = ({
  onPress,
  disabled,
  label,
}: {
  onPress: () => void;
  disabled?: boolean;
  label?: string;
}) => {
  const { t } = useTranslation("chat");

  return (
    <IconButton
      variant="soft"
      color="neutral"
      padding={6}
      disabled={disabled}
      onPress={onPress}
      accessibilityLabel={label ?? t("contextMenu.markAsRead")}
    >
      <CheckIcon size={14} weight="bold" />
    </IconButton>
  );
};

const MessagePreviewBody = observer(
  ({ message }: { message: Message | QueuedMessage | null | undefined }) => {
    const app = useAppStore();
    const { t, i18n } = useTranslation("common");

    if (!message)
      return (
        <Typography level="body-sm" textColor="muted" style={styles.body}>
          {t("notifications.noMessagesYet")}
        </Typography>
      );

    const authorName =
      ("member" in message ? message.member?.displayName : undefined) ||
      message.author?.displayName;
    const plainContent = plainMessagePreview(
      message.content?.replace(MENTION_REGEX, "") ?? "",
      app,
      i18n.t,
      i18n.language,
    ).trim();
    const preview =
      plainContent && plainContent.length > PREVIEW_MAX_CHARS
        ? `${plainContent.slice(0, PREVIEW_MAX_CHARS)}…`
        : plainContent;

    return (
      <Box style={[styles.body, styles.previewRow]}>
        <UserAvatar user={message.author ?? undefined} size={32} />
        <Box style={styles.previewText}>
          <Box style={styles.authorRow}>
            <Typography
              level="label-sm"
              weight="bold"
              truncate="single"
              style={styles.authorName}
            >
              {authorName}
            </Typography>
            <Typography level="body-xs" textColor="muted">
              {formatInboxTime(message.createdAt)}
            </Typography>
          </Box>
          <Typography
            level="body-sm"
            textColor={preview ? undefined : "muted"}
            numberOfLines={3}
          >
            {preview || t("notifications.sentAttachment")}
          </Typography>
        </Box>
      </Box>
    );
  },
);

export const UnreadDMChannelItem = observer(
  ({ channel }: { channel: Channel }) => {
    const { t } = useTranslation("common");
    const { t: tChat } = useTranslation("chat");
    const app = useAppStore();
    const openChannel = useOpenChannel();
    const readState = app.readStates.get(channel.id);
    const mentionCount = readState?.mentionCount ?? 0;

    const title = (() => {
      if (channel.type === ChannelType.DM)
        return channel.dmRecipient?.displayName ?? tChat("deletedUser");

      if (channel.name) return markdownToPlainText(channel.name);

      const names = channel.dmRecipientsList
        .map((user) => user.displayName)
        .filter(Boolean);

      if (!names.length) return t("notifications.groupDmChannel");
      if (names.length <= 2) return names.join(", ");
      return `${names.slice(0, 2).join(", ")}, +${names.length - 2}`;
    })();

    return (
      <InboxCard
        icon={<ChannelAvatar channel={channel} />}
        title={title}
        subtitle={
          channel.type === ChannelType.DM
            ? t("notifications.directMessage")
            : t("notifications.groupDmChannel")
        }
        onPress={() => openChannel(channel.id)}
        actions={
          <>
            <CountBadge count={mentionCount} />
            <MarkAsReadButton
              disabled={!readState?.isUnread}
              onPress={() => void readState?.ack()}
            />
          </>
        }
      >
        <MessagePreviewBody message={channel.lastMessage} />
      </InboxCard>
    );
  },
);

export const MentionedChannelItem = observer(
  ({ channel }: { channel: Channel }) => {
    const app = useAppStore();
    const openChannel = useOpenChannel();
    const space = channel.space;
    const readState = app.readStates.get(channel.id);
    const mentionCount = readState?.mentionCount ?? 0;
    const message = channel.lastMentionMessage;

    if (!space) return null;

    return (
      <InboxCard
        icon={<ChannelAvatar channel={channel} />}
        title={
          <ChannelName
            hash
            name={channel.name}
            spaceId={channel.spaceId}
            level="body-sm"
            textStyle={{ fontWeight: "700" }}
          />
        }
        subtitle={space.name}
        onPress={() => openChannel(channel.id, message?.id)}
        actions={
          <>
            <CountBadge count={mentionCount} />
            <MarkAsReadButton
              disabled={mentionCount <= 0}
              onPress={() => void readState?.ack()}
            />
          </>
        }
      >
        <MessagePreviewBody message={message} />
      </InboxCard>
    );
  },
);

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  previewText: {
    flex: 1,
    minWidth: 0,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  authorName: {
    flexShrink: 1,
  },
});
