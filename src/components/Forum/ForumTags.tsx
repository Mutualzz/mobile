import { MessageReactionEmoji } from "@components/Message/MessageReactionEmoji";
import { useAppStore } from "@hooks/useStores";
import type { APIForumTag, Snowflake } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { forumEmojiToReaction } from "@utils/forums";
import { observer } from "mobx-react-lite";
import { ShieldCheckIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

interface TagEmojiProps {
  emojiId: Snowflake | null;
  emojiName: string | null;
  size?: number;
}

export const ForumTagEmoji = observer(
  ({ emojiId, emojiName, size = 14 }: TagEmojiProps) => {
    const app = useAppStore();
    const emoji = forumEmojiToReaction(app, emojiId, emojiName);
    if (!emoji) return null;
    return <MessageReactionEmoji emoji={emoji} size={size} />;
  },
);

interface TagPillProps {
  tag: APIForumTag;
  selected?: boolean;
  disabled?: boolean;
  onToggle?: () => void;
}

export const ForumTagPill = ({
  tag,
  selected,
  disabled,
  onToggle,
}: TagPillProps) => {
  const { theme } = useTheme();
  const { t } = useTranslation("chat");

  const content = (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={1}
      px={2}
      py={0.75}
      style={{
        borderRadius: 999,
        borderWidth: 1,
        borderColor: selected
          ? theme.colors.primary
          : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" }),
        backgroundColor: selected
          ? formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
          : formatColor(theme.colors.surface, { alpha: 80, format: "hexa" }),
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <ForumTagEmoji emojiId={tag.emojiId} emojiName={tag.emojiName} />
      <Typography level="body-xs" weight={500} numberOfLines={1}>
        {tag.name}
      </Typography>
      {tag.moderated && onToggle ? (
        <ShieldCheckIcon
          size={12}
          weight="fill"
          color={theme.typography.colors.muted}
        />
      ) : null}
    </Box>
  );

  if (!onToggle) return content;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        tag.moderated ? `${tag.name}, ${t("forum.moderatedTag")}` : tag.name
      }
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onToggle}
    >
      {content}
    </Pressable>
  );
};

interface AppliedTagsProps {
  tags: APIForumTag[];
  appliedTagIds: Snowflake[];
}

export const ForumAppliedTags = ({ tags, appliedTagIds }: AppliedTagsProps) => {
  const applied = tags.filter((tag) => appliedTagIds.includes(tag.id));
  if (applied.length === 0) return null;
  return (
    <Box flexDirection="row" flexWrap="wrap" gap={1}>
      {applied.map((tag) => (
        <ForumTagPill key={tag.id} tag={tag} />
      ))}
    </Box>
  );
};

interface TagPickerProps {
  tags: APIForumTag[];
  value: Snowflake[];
  onChange: (value: Snowflake[]) => void;
  canUseModerated: boolean;
  initialValue?: Snowflake[];
  max?: number;
}

export const ForumTagPicker = ({
  tags,
  value,
  onChange,
  canUseModerated,
  initialValue = [],
  max = 5,
}: TagPickerProps) => (
  <Box flexDirection="row" flexWrap="wrap" gap={1.5}>
    {tags.map((tag) => {
      const selected = value.includes(tag.id);
      const lockedModerated =
        tag.moderated && !canUseModerated && !initialValue.includes(tag.id);
      const removalLocked =
        tag.moderated && !canUseModerated && initialValue.includes(tag.id);
      if (lockedModerated) return null;
      return (
        <ForumTagPill
          key={tag.id}
          tag={tag}
          selected={selected}
          disabled={removalLocked || (!selected && value.length >= max)}
          onToggle={() =>
            onChange(
              selected
                ? value.filter((tagId) => tagId !== tag.id)
                : [...value, tag.id],
            )
          }
        />
      );
    })}
  </Box>
);
