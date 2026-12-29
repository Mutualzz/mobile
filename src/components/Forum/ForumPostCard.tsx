import { missingAuthorKey } from "@utils/missingAuthor";
import { ForumAppliedTags } from "@components/Forum/ForumTags";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { MessageReactionEmoji } from "@components/Message/MessageReactionEmoji";
import { Paper } from "@components/Paper";
import { useThreadActions } from "@components/Thread/ThreadActionsPage";
import { useOpenThread } from "@hooks/useOpenThread";
import { useAppStore } from "@hooks/useStores";
import { getMessageAuthorColor, reactionEmojisMatch } from "@mutualzz/client";
import type { APIAttachment, APIForum } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Message } from "@stores/objects/Message";
import { forumEmojiToReaction } from "@utils/forums";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import {
  ChatCircleIcon,
  ChatTeardropTextIcon,
  LockSimpleIcon,
  PushPinIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Image, Pressable } from "react-native";

const THUMBNAIL_SIZE = 72;
const GALLERY_IMAGE_HEIGHT = 120;
const LONG_PRESS_DELAY_MS = 350;
const PREVIEW_LINE_HEIGHT = 20;
const PREVIEW_LINES = 2;

export const forumPostThumbnail = (message: Message | null) =>
  message?.attachments.find(
    (attachment: APIAttachment) =>
      attachment.contentType.startsWith("image/") &&
      !attachment.spoiler &&
      !attachment.nsfw &&
      !attachment.nsfwStatus &&
      !!attachment.url,
  ) ?? null;

const DefaultReaction = observer(
  ({ message, forum }: { message: Message; forum: APIForum }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const emoji = forumEmojiToReaction(
      app,
      forum.defaultReactionEmojiId,
      forum.defaultReactionEmojiName,
    );
    if (!emoji) return null;

    const reaction = message.reactions.find((existing) =>
      reactionEmojisMatch(existing.emoji, emoji),
    );
    const active = !!reaction?.me;
    const count = reaction?.count ?? 0;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("a11y.toggleReaction", { value: count })}
        accessibilityState={{ selected: active }}
        hitSlop={8}
        onPress={() => void message.toggleReaction(reaction?.emoji ?? emoji)}
      >
        <Box
          flexDirection="row"
          alignItems="center"
          gap={1.5}
          px={2}
          py={1}
          style={{
            borderRadius: 8,
            borderWidth: 1,
            borderColor: active
              ? theme.colors.primary
              : formatColor(theme.colors.neutral, {
                  alpha: 24,
                  format: "hexa",
                }),
            backgroundColor: active
              ? formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
              : formatColor(theme.colors.surface, {
                  alpha: 80,
                  format: "hexa",
                }),
          }}
        >
          <MessageReactionEmoji emoji={emoji} size={16} />
          <Typography level="body-xs" textColor={active ? "primary" : "muted"}>
            {count}
          </Typography>
        </Box>
      </Pressable>
    );
  },
);

interface Props {
  post: Channel;
  forum: APIForum | undefined;
  layout: "list" | "gallery";
}

export const ForumPostCard = observer(({ post, forum, layout }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const openThread = useOpenThread();
  const openThreadActions = useThreadActions();
  const firstMessage = app.channels.forumFirstMessage(post.id);
  const thumbnail = forumPostThumbnail(firstMessage);
  const isUnread = !!app.readStates.get(post.id)?.isUnread;
  const replyCount = Math.max((post.thread?.messageCount ?? 1) - 1, 0);
  const authorMember = firstMessage
    ? post.space?.members.peek(firstMessage.authorId)
    : undefined;
  const authorName =
    authorMember?.displayName ??
    firstMessage?.author?.displayName ??
    t(missingAuthorKey(firstMessage));
  const authorColor = getMessageAuthorColor({
    showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
    primaryTextColor: theme.typography.colors.primary,
    roleColor: authorMember?.highestRole?.color,
    accentColor: firstMessage?.author?.accentColor,
  });
  const preview = firstMessage?.content
    ? firstMessage.content.replace(/\s*\n+\s*/g, " ")
    : null;
  const lastActivity = post.thread?.lastActivityAt ?? post.createdAt;
  const appliedTagIds = post.thread?.appliedTagIds ?? [];
  const isGallery = layout === "gallery";
  const mutedColor = theme.typography.colors.muted;

  const tagsRow =
    post.isPinnedPost || (forum && appliedTagIds.length > 0) ? (
      <Box flexDirection="row" alignItems="center" flexWrap="wrap" gap={1}>
        {post.isPinnedPost ? (
          <PushPinIcon size={16} weight="fill" color={theme.colors.primary} />
        ) : null}
        {forum && appliedTagIds.length > 0 ? (
          <ForumAppliedTags tags={forum.tags} appliedTagIds={appliedTagIds} />
        ) : null}
      </Box>
    ) : null;

  const title = (
    <Box flexDirection="row" alignItems="center" gap={1}>
      {post.threadLocked ? (
        <LockSimpleIcon size={14} weight="fill" color={mutedColor} />
      ) : null}
      <Box flex={1} minWidth={0}>
        <Typography
          level="title-md"
          weight={isUnread ? 800 : 700}
          textColor={isUnread ? "primary" : "secondary"}
          numberOfLines={isGallery ? 2 : 1}
        >
          {markdownToPlainText(post.name)}
        </Typography>
      </Box>
    </Box>
  );

  const authorRow = (
    <Box flexDirection="row" alignItems="center" gap={2}>
      {firstMessage ? (
        <Box flexShrink={1} minWidth={0}>
          <Typography
            level="body-sm"
            weight={600}
            style={{ color: String(authorColor) }}
            numberOfLines={1}
          >
            {authorName}
          </Typography>
        </Box>
      ) : null}
      <Typography level="body-xs" textColor="muted">
        {dayjs(lastActivity).fromNow()}
      </Typography>
    </Box>
  );

  const previewLine = firstMessage ? (
    preview ? (
      <Box
        style={{
          maxHeight: PREVIEW_LINE_HEIGHT * PREVIEW_LINES,
          overflow: "hidden",
        }}
      >
        <MarkdownRenderer
          role="preview"
          level="body-sm"
          textColor="muted"
          value={preview}
          spaceId={post.spaceId}
        />
      </Box>
    ) : null
  ) : (
    <Typography level="body-sm" textColor="muted" numberOfLines={1}>
      {t("forum.firstMessageDeleted")}
    </Typography>
  );

  const footer = (
    <Box flexDirection="row" alignItems="center" flexWrap="wrap" gap={2}>
      {firstMessage && forum ? (
        <DefaultReaction message={firstMessage} forum={forum} />
      ) : null}
      <Box flexDirection="row" alignItems="center" gap={1.5}>
        <ChatCircleIcon size={18} weight="fill" color={mutedColor} />
        <Typography level="body-sm" textColor="muted">
          {replyCount}
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={markdownToPlainText(post.name)}
      onPress={() => void openThread(post.id)}
      onLongPress={() => openThreadActions(post)}
      delayLongPress={LONG_PRESS_DELAY_MS}
      style={{ flex: isGallery ? 1 : undefined }}
    >
      {({ pressed }) => (
        <Paper
          variant="elevation"
          surfaceRole="card"
          elevation={app.settings?.preferEmbossed ? 3 : 1}
          style={{
            borderRadius: 16,
            overflow: "hidden",
            opacity: pressed ? 0.85 : 1,
            flex: isGallery ? 1 : undefined,
          }}
        >
          {isGallery ? (
            <>
              <Box
                alignItems="center"
                justifyContent="center"
                style={{
                  height: GALLERY_IMAGE_HEIGHT,
                  backgroundColor: formatColor(theme.colors.neutral, {
                    alpha: 10,
                    format: "hexa",
                  }),
                }}
              >
                {thumbnail ? (
                  <Image
                    source={{ uri: thumbnail.url }}
                    style={{ width: "100%", height: "100%" }}
                    resizeMode="cover"
                  />
                ) : (
                  <ChatTeardropTextIcon
                    size={32}
                    weight="fill"
                    color={mutedColor}
                  />
                )}
              </Box>
              <Box p={3} gap={1.5} flex={1}>
                {tagsRow}
                {authorRow}
                {title}
                {previewLine}
                <Box flex={1} />
                {footer}
              </Box>
            </>
          ) : (
            <Box flexDirection="row" gap={3} p={4}>
              <Box flex={1} minWidth={0} gap={2}>
                {tagsRow}
                {authorRow}
                <Box gap={1}>
                  {title}
                  {previewLine}
                </Box>
                {footer}
              </Box>
              {thumbnail ? (
                <Image
                  source={{ uri: thumbnail.url }}
                  style={{
                    width: THUMBNAIL_SIZE,
                    height: THUMBNAIL_SIZE,
                    borderRadius: 8,
                  }}
                  resizeMode="cover"
                />
              ) : null}
            </Box>
          )}
        </Paper>
      )}
    </Pressable>
  );
});
