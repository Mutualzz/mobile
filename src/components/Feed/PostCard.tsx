import { PostFeedActions } from "@components/Feed/PostFeedActions";
import { PostFeedHeader } from "@components/Feed/PostFeedHeader";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { MessageEmbed } from "@components/Message/MessageEmbed";
import { MessageSticker } from "@components/Message/MessageSticker";
import { PostCardShell } from "@components/Feed/PostCardShell";
import { PostHashtags } from "@components/Feed/PostHashtags";
import { ExpressionType } from "@mutualzz/types";
import { Box } from "@mutualzz/ui-native";
import type { Post } from "@stores/objects/Post";
import { GIF_ONLY_URL_PATTERN } from "@utils/gifs";
import { observer } from "mobx-react-lite";

interface Props {
  post: Post;
  defaultCommentsOpen?: boolean;
}

export const PostCard = observer(({ post, defaultCommentsOpen }: Props) => {
  const stickerExpressions = post.expressions.filter(
    (e) => e.type === ExpressionType.Sticker,
  );

  const hasGifEmbed = post.embeds.some((e) => e.type === "gifv");
  const isOnlyGifUrl =
    hasGifEmbed &&
    !!post.content &&
    GIF_ONLY_URL_PATTERN.test(post.content.trim()) &&
    !post.content.trim().includes(" ");

  return (
    <PostCardShell post={post}>
      <PostFeedHeader post={post} />

      {post.content && !isOnlyGifUrl && (
        <MarkdownRenderer role="profile" value={post.content} />
      )}

      {stickerExpressions.length > 0 && (
        <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {stickerExpressions.map((sticker) => (
            <MessageSticker key={sticker.id} sticker={sticker} />
          ))}
        </Box>
      )}

      {post.embeds.length > 0 && (
        <Box style={{ gap: 8 }}>
          {post.embeds.map((embed, index) => (
            <MessageEmbed key={index} embed={embed} />
          ))}
        </Box>
      )}

      <PostHashtags post={post} />

      <PostFeedActions post={post} defaultCommentsOpen={defaultCommentsOpen} />
    </PostCardShell>
  );
});
