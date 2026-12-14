import { IconButton } from "@components/IconButton";
import { PostAttachment } from "@components/Feed/PostAttachment";
import { NsfwMediaBlur } from "@components/Message/NsfwMediaBlur";
import { PostFeedActions } from "@components/Feed/PostFeedActions";
import { PostFeedHeader } from "@components/Feed/PostFeedHeader";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { MessageSticker } from "@components/Message/MessageSticker";
import { PostCardShell } from "@components/Feed/PostCardShell";
import { PostHashtags } from "@components/Feed/PostHashtags";
import { ExpressionType } from "@mutualzz/types";
import { Box, useTheme } from "@mutualzz/ui-native";
import type { Post } from "@stores/objects/Post";
import { FEED_MEDIA_ASPECT_RATIO } from "@utils/feedLayout";
import { observer } from "mobx-react-lite";
import { useRecyclingState } from "@shopify/flash-list";
import { SpeakerHighIcon, SpeakerSlashIcon } from "phosphor-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Pressable,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

interface Props {
  post: Post;
  defaultCommentsOpen?: boolean;
  isActive?: boolean;
}

export const MediaPostCard = observer(
  ({ post, defaultCommentsOpen, isActive = true }: Props) => {
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const listRef = useRef<FlatList>(null);
    const [activeIndex, setActiveIndex] = useRecyclingState(0, [post.id], () =>
      listRef.current?.scrollToOffset({ offset: 0, animated: false }),
    );
    const [mediaWidth, setMediaWidth] = useState(0);
    const [videoMuted, setVideoMuted] = useRecyclingState(true, [post.id]);

    const media = post.attachments;
    const mediaHeight =
      mediaWidth > 0 ? Math.round(mediaWidth / FEED_MEDIA_ASPECT_RATIO) : 0;
    const hasVideo = media.some((attachment) =>
      attachment.contentType.startsWith("video/"),
    );
    const stickerExpressions = post.expressions.filter(
      (expression) => expression.type === ExpressionType.Sticker,
    );

    const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (mediaWidth <= 0) return;
      const index = Math.round(event.nativeEvent.contentOffset.x / mediaWidth);
      setActiveIndex(index, true);
    };

    const scrollToIndex = (index: number) => {
      listRef.current?.scrollToIndex({ index, animated: true });
    };

    return (
      <PostCardShell post={post}>
        <PostFeedHeader post={post} />

        {post.content && (
          <MarkdownRenderer role="profile" value={post.content} />
        )}

        {stickerExpressions.length > 0 && (
          <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {stickerExpressions.map((sticker) => (
              <MessageSticker key={sticker.id} sticker={sticker} />
            ))}
          </Box>
        )}

        <Box
          onLayout={(event) => {
            const nextWidth = Math.round(event.nativeEvent.layout.width);
            if (nextWidth !== mediaWidth) setMediaWidth(nextWidth);
          }}
          style={{
            width: "100%",
            borderRadius: 10,
            overflow: "hidden",
            backgroundColor: theme.colors.background,
            ...(mediaHeight > 0
              ? { height: mediaHeight }
              : { aspectRatio: FEED_MEDIA_ASPECT_RATIO }),
          }}
        >
          {mediaWidth > 0 && (
            <FlatList
              ref={listRef}
              horizontal
              pagingEnabled
              data={media}
              keyExtractor={(item) => item.id}
              onScroll={onScroll}
              scrollEventThrottle={16}
              showsHorizontalScrollIndicator={false}
              getItemLayout={(_, index) => ({
                length: mediaWidth,
                offset: mediaWidth * index,
                index,
              })}
              renderItem={({ item, index }) => (
                <Box style={{ width: mediaWidth, height: mediaHeight }}>
                  <NsfwMediaBlur active={post.nsfw} borderRadius={0}>
                    <PostAttachment
                      attachment={item}
                      maxWidth={mediaWidth}
                      aspectRatio={FEED_MEDIA_ASPECT_RATIO}
                      isActive={isActive && activeIndex === index}
                      muted={videoMuted}
                    />
                  </NsfwMediaBlur>
                </Box>
              )}
            />
          )}

          {hasVideo && (
            <Box style={{ position: "absolute", top: 10, right: 10 }}>
              <IconButton
                size="sm"
                variant="soft"
                accessibilityLabel={t("feed.media.volume")}
                accessibilityState={{ checked: !videoMuted }}
                onPress={() => setVideoMuted((muted) => !muted)}
              >
                {videoMuted ? (
                  <SpeakerSlashIcon size={18} />
                ) : (
                  <SpeakerHighIcon size={18} />
                )}
              </IconButton>
            </Box>
          )}

          {media.length > 1 && (
            <Box
              style={{
                position: "absolute",
                bottom: 10,
                left: 0,
                right: 0,
                flexDirection: "row",
                justifyContent: "center",
                gap: 6,
              }}
            >
              {media.map((attachment, index) => (
                <Pressable
                  key={attachment.id}
                  onPress={() => scrollToIndex(index)}
                  accessibilityLabel={t("feed.media.goToMediaA11y", {
                    index: index + 1,
                  })}
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor:
                      index === activeIndex
                        ? theme.colors.primary
                        : theme.typography.colors.muted,
                  }}
                />
              ))}
            </Box>
          )}
        </Box>

        <PostHashtags post={post} />

        <PostFeedActions
          post={post}
          defaultCommentsOpen={defaultCommentsOpen}
        />
      </PostCardShell>
    );
  },
);
