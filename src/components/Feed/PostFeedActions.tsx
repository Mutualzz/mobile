import { usePostCommentsSheet } from "@components/Feed/PostCommentsPage";
import { useSharePostSheet } from "@components/Feed/SharePostPage";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Post } from "@stores/objects/Post";
import { useScaledReactionChipStyle } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import {
  BookmarkSimpleIcon,
  ChatCircleIcon,
  HeartIcon,
  RepeatIcon,
  type IconProps,
} from "phosphor-react-native";
import { useEffect, useRef, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

const ACTION_ICON_SIZE = 16;

interface ActionPillProps {
  label: string;
  icon: ComponentType<IconProps>;
  count?: number;
  active?: boolean;
  onPress: () => void;
}

const ActionPill = ({
  label,
  icon: Icon,
  count,
  active = false,
  onPress,
}: ActionPillProps) => {
  const { theme } = useTheme();
  const chipStyle = useScaledReactionChipStyle();
  const contentColor = active
    ? formatColor(theme.colors.primary)
    : formatColor(theme.typography.colors.primary);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        borderRadius: 8,
        ...chipStyle,
        borderWidth: 1,
        borderColor: active
          ? theme.colors.primary
          : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" }),
        backgroundColor: active
          ? formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
          : formatColor(theme.colors.surface, { alpha: 80, format: "hexa" }),
      }}
    >
      <Icon
        size={ACTION_ICON_SIZE}
        weight={active ? "fill" : "regular"}
        color={contentColor}
      />
      {count != null ? (
        <Typography level="body-sm" style={{ color: contentColor }}>
          {count}
        </Typography>
      ) : null}
    </Pressable>
  );
};

interface Props {
  post: Post;
  defaultCommentsOpen?: boolean;
}

export const PostFeedActions = observer(
  ({ post, defaultCommentsOpen }: Props) => {
    const { t } = useTranslation("chat");
    const openComments = usePostCommentsSheet();
    const openShare = useSharePostSheet();
    const openedOnMountRef = useRef(false);

    useEffect(() => {
      if (!defaultCommentsOpen || openedOnMountRef.current) return;
      openedOnMountRef.current = true;
      openComments(post);
    }, [defaultCommentsOpen, openComments, post]);

    return (
      <Box
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 10,
        }}
      >
        <ActionPill
          label={post.liked ? t("feed.actions.unlike") : t("feed.actions.like")}
          icon={HeartIcon}
          count={post.likeCount}
          active={post.liked}
          onPress={() => void post.toggleLike().catch(() => undefined)}
        />
        <ActionPill
          label={t("feed.comments.title")}
          icon={ChatCircleIcon}
          count={post.commentCount}
          onPress={() => openComments(post)}
        />
        <ActionPill
          label={t("feed.share.title")}
          icon={RepeatIcon}
          count={post.shareCount}
          active={post.shared}
          onPress={() => openShare(post)}
        />
        <ActionPill
          label={
            post.saved
              ? t("feed.actions.unsavePost")
              : t("feed.actions.savePost")
          }
          icon={BookmarkSimpleIcon}
          active={post.saved}
          onPress={() => void post.toggleSave().catch(() => undefined)}
        />
      </Box>
    );
  },
);
