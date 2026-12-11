import { useCommentActionsPage } from "@components/Feed/CommentActionsPage";
import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { SheetPage } from "@components/Sheet/SheetPage";
import { CommentListSkeleton } from "@components/Skeletons";
import { IconButton } from "@components/IconButton";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { MessageEmbed } from "@components/Message/MessageEmbed";
import { MessageSticker } from "@components/Message/MessageSticker";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { calendarStrings } from "@mutualzz/client";
import { ExpressionType } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Button, Typography, useTheme } from "@mutualzz/ui-native";
import type { Post } from "@stores/objects/Post";
import type { PostComment } from "@stores/objects/PostComment";
import type { Expression } from "@stores/objects/Expression";
import type { GifResult } from "@utils/gifs";
import { GIF_ONLY_URL_PATTERN, resolveGifSendUrl } from "@utils/gifs";
import { useScaledFeedPreviewSizes } from "@utils/accessibilityLayout";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import {
  findCustomEmojiByLabel,
  getCustomEmojiLabel,
} from "@utils/expressions";
import { expandCustomEmojiShortcodes } from "@utils/markdown/composerQueries";
import { replaceRange } from "@utils/markdown/textUtils";
import {
  buildCommentThreads,
  COMMENTS_PAGE_SIZE,
  getOldestCommentId,
  REPLY_PREVIEW_COUNT,
  type CommentSort,
} from "@utils/postComments";
import { useMutation, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import {
  ChatCircleIcon,
  DotsThreeIcon,
  SmileyIcon,
  SortAscendingIcon,
  SortDescendingIcon,
  XIcon,
} from "phosphor-react-native";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Keyboard, Pressable } from "react-native";

const MAX_STICKERS = 3;

const CommentBody = observer(function CommentBody({
  comment,
}: {
  comment: PostComment;
}) {
  const feedSizes = useScaledFeedPreviewSizes();
  const stickerExpressions = comment.expressions.filter(
    (expression) => expression.type === ExpressionType.Sticker,
  );
  const hasGifEmbed = comment.embeds.some((embed) => embed.type === "gifv");
  const isOnlyGifUrl =
    hasGifEmbed &&
    !!comment.content &&
    GIF_ONLY_URL_PATTERN.test(comment.content.trim()) &&
    !comment.content.trim().includes(" ");

  return (
    <Box style={{ gap: 8 }}>
      {comment.content && !isOnlyGifUrl && (
        <MarkdownRenderer role="profile" value={comment.content} />
      )}
      {stickerExpressions.length > 0 && (
        <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {stickerExpressions.map((sticker) => (
            <MessageSticker
              key={sticker.id}
              sticker={sticker}
              size={feedSizes.commentSticker}
            />
          ))}
        </Box>
      )}
      {comment.embeds.length > 0 && (
        <Box style={{ gap: 6 }}>
          {comment.embeds.map((embed, index) => (
            <MessageEmbed key={index} embed={embed} compact />
          ))}
        </Box>
      )}
    </Box>
  );
});

const CommentRow = observer(function CommentRow({
  comment,
  onReply,
  onOpenActions,
  isActive = false,
}: {
  comment: PostComment;
  onReply: (comment: PostComment) => void;
  onOpenActions: (comment: PostComment) => void;
  isActive?: boolean;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");

  return (
    <Pressable
      onLongPress={() => onOpenActions(comment)}
      delayLongPress={250}
      style={{
        flexDirection: "row",
        gap: 10,
        borderRadius: 10,
        outlineWidth: isActive ? 2 : 0,
        outlineColor: `${theme.colors.primary}66`,
        outlineStyle: "solid",
      }}
    >
      <UserAvatar user={comment.author} size="sm" />
      <Box style={{ flex: 1, minWidth: 0, gap: 10 }}>
        <Box
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <Box
            style={{
              flex: 1,
              minWidth: 0,
              flexDirection: "row",
              alignItems: "baseline",
              gap: 6,
            }}
          >
            <Typography level="body-sm" weight={700} truncate="single">
              {comment.author?.displayName ?? t("unknownUser")}
            </Typography>
            <Typography level="body-xs" textColor="muted">
              {dayjs(comment.createdAt).calendar(undefined, calendarStrings)}
            </Typography>
          </Box>
          <IconButton
            variant="plain"
            padding={4}
            onPress={() => onOpenActions(comment)}
            accessibilityLabel={tCommon("a11y.moreOptions")}
          >
            <DotsThreeIcon size={16} />
          </IconButton>
        </Box>

        <CommentBody comment={comment} />

        <Pressable onPress={() => onReply(comment)}>
          <Typography level="body-xs" weight={600} textColor="muted">
            {t("feed.comments.reply")}
          </Typography>
        </Pressable>
      </Box>
    </Pressable>
  );
});

function ReplyThread({
  replies,
  onReply,
  onOpenActions,
  replyingToId,
}: {
  replies: PostComment[];
  onReply: (comment: PostComment) => void;
  onOpenActions: (comment: PostComment) => void;
  replyingToId?: string | null;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const [expanded, setExpanded] = useState(
    replies.length <= REPLY_PREVIEW_COUNT,
  );

  if (replies.length === 0) return null;

  const hiddenCount = Math.max(0, replies.length - REPLY_PREVIEW_COUNT);
  const visibleReplies = expanded
    ? replies
    : replies.slice(0, REPLY_PREVIEW_COUNT);

  return (
    <Box
      style={{
        paddingLeft: 36,
        paddingTop: 4,
        gap: 14,
        borderLeftWidth: 2,
        borderLeftColor: theme.typography.colors.muted,
      }}
    >
      {visibleReplies.map((reply) => (
        <CommentRow
          key={reply.id}
          comment={reply}
          onReply={onReply}
          onOpenActions={onOpenActions}
          isActive={replyingToId === reply.id}
        />
      ))}

      {!expanded && hiddenCount > 0 && (
        <Pressable onPress={() => setExpanded(true)}>
          <Typography level="body-xs" weight={600} textColor="muted">
            {t("feed.comments.viewReplies", { count: hiddenCount })}
          </Typography>
        </Pressable>
      )}

      {expanded && replies.length > REPLY_PREVIEW_COUNT && (
        <Pressable onPress={() => setExpanded(false)}>
          <Typography level="body-xs" weight={600} textColor="muted">
            {t("feed.comments.hideReplies")}
          </Typography>
        </Pressable>
      )}
    </Box>
  );
}

function commentsTitle(title: string, count: number) {
  return count > 0 ? `${title} · ${count}` : title;
}

const PostCommentsPage = observer(({ post }: { post: Post }) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const page = useSheetPage();
  const openPicker = useExpressionPickerPage();
  const openCommentActions = useCommentActionsPage();
  const feedSizes = useScaledFeedPreviewSizes();
  const [content, setContent] = useState("");
  const [stickers, setStickers] = useState<Expression[]>([]);
  const [replyingTo, setReplyingTo] = useState<PostComment | null>(null);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [sort, setSort] = useState<CommentSort>("newest");
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const { setTitle } = page;
  const commentsLabel = t("feed.comments.title");
  useEffect(() => {
    setTitle(commentsTitle(commentsLabel, post.commentCount));
  }, [setTitle, commentsLabel, post.commentCount]);

  const { isLoading } = useQuery({
    queryKey: ["post-comments", post.id],
    queryFn: async () => {
      const batch = await post.getComments({ limit: COMMENTS_PAGE_SIZE });
      setHasMore(batch.length >= COMMENTS_PAGE_SIZE);
      return batch;
    },
  });

  const { mutate: submit, isPending } = useMutation({
    mutationFn: () =>
      post.addComment(
        expandCustomEmojiShortcodes(content.trim(), (name) =>
          findCustomEmojiByLabel(
            app.expressions.all,
            name,
            app.account?.id ?? "",
            null,
            null,
            app.spaces.all.map((space) => space.id),
          ),
        ),
        stickers.map((sticker) => sticker.id),
        replyingTo?.id,
      ),
    onSuccess: () => {
      setContent("");
      setStickers([]);
      setReplyingTo(null);
    },
  });

  const handleSelectSticker = (sticker: Expression) =>
    setStickers((previous) => {
      if (previous.some((picked) => picked.id === sticker.id)) return previous;
      if (previous.length >= MAX_STICKERS) return previous;
      return [...previous, sticker];
    });

  const handleGif = (gif: GifResult) => {
    const url = resolveGifSendUrl(gif);
    setContent((previous) => {
      const needsSpace = previous.length > 0 && !/\s$/.test(previous);
      return `${previous}${needsSpace ? " " : ""}${url}`;
    });
  };

  const insertIntoContent = (insert: string) => {
    const insertStart = Math.min(selection.start, content.length);
    const replaced = replaceRange(content, insertStart, selection.end, insert);
    const caret = insertStart + insert.length;
    setContent(replaced.text);
    setSelection({ start: caret, end: caret });
  };

  const handleSelectEmoji = (emoji: PickerEmoji, skinTone: SkinTone) => {
    const unified =
      (skinTone && emoji.skinVariations?.[skinTone]?.unified) || emoji.unified;
    insertIntoContent(unifiedToEmoji(unified));
  };

  const handleSelectCustomEmoji = (expression: Expression) => {
    const label = getCustomEmojiLabel(
      app.expressions.all,
      expression,
      app.account?.id ?? "",
      null,
      null,
      app.spaces.all.map((space) => space.id),
    );
    insertIntoContent(`:${label}:`);
  };

  const showPicker = () => {
    Keyboard.dismiss();
    openPicker(
      `post-comments-${post.id}`,
      {
        onSelectEmoji: handleSelectEmoji,
        onSelectCustomEmoji: handleSelectCustomEmoji,
        onSelectSticker: handleSelectSticker,
        onSelectGif: handleGif,
      },
      "stickers",
    );
  };

  const handleReply = (comment: PostComment) => {
    setReplyingTo(comment);
    if (comment.repliedToId) {
      const mentionName = comment.author?.displayName ?? "user";
      setContent(`@${mentionName} `);
    } else {
      setContent("");
    }
  };

  const openActions = (comment: PostComment) => {
    Keyboard.dismiss();
    openCommentActions(post, comment, handleReply);
  };

  const loadMore = async () => {
    const before = getOldestCommentId(post.comments.all);
    if (!before || loadingMore) return;

    setLoadingMore(true);
    try {
      const batch = await post.loadMoreComments(before, COMMENTS_PAGE_SIZE);
      setHasMore(batch.length >= COMMENTS_PAGE_SIZE);
    } finally {
      setLoadingMore(false);
    }
  };

  const canSubmit = !!content.trim() || stickers.length > 0;
  const threads = buildCommentThreads(post.comments.all, sort);
  const showSort = !isLoading && post.comments.count > 1;

  const composer = (
    <Box
      style={{
        gap: 10,
        paddingTop: 10,
        paddingHorizontal: 16,
        paddingBottom: 8,
        borderTopWidth: 1,
        borderTopColor: formatColor(theme.typography.colors.muted, {
          alpha: 20,
          format: "hexa",
        }),
      }}
    >
      {replyingTo && (
        <Box
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: 8,
            backgroundColor: formatColor(theme.colors.primary, {
              alpha: 8,
              format: "hexa",
            }),
          }}
        >
          <Typography level="body-xs" textColor="muted">
            {t("reply.banner", {
              name: replyingTo.author?.displayName ?? t("unknown"),
            })}
          </Typography>
          <IconButton
            variant="plain"
            padding={4}
            onPress={() => setReplyingTo(null)}
          >
            <XIcon size={14} />
          </IconButton>
        </Box>
      )}

      {stickers.length > 0 && (
        <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {stickers.map((sticker) => (
            <Box key={sticker.id} style={{ position: "relative" }}>
              <Image
                source={{ uri: sticker.url }}
                style={{
                  width: feedSizes.commentSticker,
                  height: feedSizes.commentSticker,
                }}
                resizeMode="contain"
              />
              <IconButton
                variant="plain"
                padding={2}
                onPress={() =>
                  setStickers((previous) =>
                    previous.filter((picked) => picked.id !== sticker.id),
                  )
                }
                style={{ position: "absolute", top: -4, right: -4 }}
              >
                <XIcon size={12} />
              </IconButton>
            </Box>
          ))}
        </Box>
      )}

      <Box style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
        <Box style={{ flex: 1 }}>
          <MarkdownInput
            value={content}
            onChange={setContent}
            selection={selection}
            onChangeSelection={setSelection}
            placeholder={
              replyingTo
                ? t("feed.comments.replyPlaceholder", {
                    name:
                      replyingTo.author?.displayName ??
                      t("feed.comments.replyFallback"),
                  })
                : t("feed.comments.placeholder")
            }
            paddingLeft={14}
            paddingRight={14}
            paddingTop={12}
            paddingBottom={12}
            style={{ minHeight: feedSizes.commentComposerMinHeight }}
          />
        </Box>
        <IconButton
          variant="plain"
          padding={6}
          onPress={showPicker}
          accessibilityLabel={t("feed.composer.addEmojiOrSticker")}
        >
          <SmileyIcon size={20} />
        </IconButton>
        <IconButton
          variant="plain"
          padding={6}
          disabled={!canSubmit || isPending}
          onPress={() => submit()}
          accessibilityLabel={t("feed.comments.sendReply")}
        >
          <ChatCircleIcon size={20} weight="fill" />
        </IconButton>
      </Box>
    </Box>
  );

  return (
    <SheetPage footer={composer}>
      <Box style={{ gap: 18, paddingBottom: 12, paddingTop: 4 }}>
        {showSort && (
          <Box
            style={{ flexDirection: "row", justifyContent: "flex-end", gap: 4 }}
          >
            <IconButton
              variant={sort === "newest" ? "soft" : "plain"}
              padding={6}
              onPress={() => setSort("newest")}
              accessibilityLabel={t("feed.comments.sortNewest")}
            >
              <SortDescendingIcon size={18} />
            </IconButton>
            <IconButton
              variant={sort === "oldest" ? "soft" : "plain"}
              padding={6}
              onPress={() => setSort("oldest")}
              accessibilityLabel={t("feed.comments.sortOldest")}
            >
              <SortAscendingIcon size={18} />
            </IconButton>
          </Box>
        )}

        {isLoading && (
          <CommentListSkeleton label={t("feed.comments.loading")} />
        )}

        {!isLoading && post.comments.count === 0 && (
          <Box style={{ alignItems: "center", gap: 8, paddingVertical: 24 }}>
            <ChatCircleIcon size={28} color={theme.typography.colors.muted} />
            <Typography level="body-sm" textColor="muted">
              {t("feed.empty.comments")}
            </Typography>
          </Box>
        )}

        {threads.map(({ comment, replies }) => (
          <Box key={comment.id} style={{ gap: 16 }}>
            <CommentRow
              comment={comment}
              onReply={handleReply}
              onOpenActions={openActions}
              isActive={replyingTo?.id === comment.id}
            />

            <ReplyThread
              replies={replies}
              onReply={handleReply}
              onOpenActions={openActions}
              replyingToId={replyingTo?.id}
            />
          </Box>
        ))}

        {hasMore && (
          <Button
            variant="plain"
            loading={loadingMore}
            onPress={() => void loadMore()}
          >
            {loadingMore
              ? t("feed.comments.loadingMore")
              : t("feed.comments.loadMore")}
          </Button>
        )}
      </Box>
    </SheetPage>
  );
});

export function usePostCommentsSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (post: Post) =>
      show(<PostCommentsPage post={post} />, {
        key: `post-comments-${post.id}`,
        title: commentsTitle(t("feed.comments.title"), post.commentCount),
        size: "tall",
      }),
    [show, t],
  );
}
