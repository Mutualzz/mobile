import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { createColor, formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { CheckIcon } from "phosphor-react-native";
import type { ReactNode } from "react";
import { Pressable } from "react-native";

interface Props {
  title: string;
  description?: string;
  emojiId?: string | null;
  emojiUnicode?: string | null;
  icon?: ReactNode;
  selected?: boolean;
  dashed?: boolean;
  disabled?: boolean;
  role?: "checkbox" | "radio";
  onPress: () => void;
}

export const OnboardingAnswerTile = ({
  title,
  description,
  emojiId,
  emojiUnicode,
  icon,
  selected = false,
  dashed = false,
  disabled,
  role,
  onPress,
}: Props) => {
  const { theme } = useTheme();
  const hasEmoji = !!(emojiId || emojiUnicode);
  const onPrimaryColor = formatColor(theme.typography.colors.primary, {
    negate: createColor(theme.colors.primary).isLight(),
  });

  return (
    <Pressable
      accessibilityRole={role ?? "button"}
      accessibilityState={{
        checked: role ? selected : undefined,
        disabled: !!disabled,
      }}
      accessibilityLabel={description ? `${title}, ${description}` : title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: disabled ? 0.6 : 1,
        backgroundColor: dashed
          ? "transparent"
          : formatColor(theme.colors.neutral, {
              alpha: pressed ? 12 : 6,
              format: "hexa",
            }),
        borderRadius: 8,
        borderWidth: 1,
        borderStyle: dashed ? "dashed" : "solid",
        borderColor: selected
          ? theme.colors.primary
          : dashed
            ? formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })
            : "transparent",
      })}
    >
      <Box
        flexDirection="row"
        alignItems="center"
        gap={2}
        px={2.5}
        py={2}
        style={{ minHeight: 56 }}
      >
        {icon ??
          (hasEmoji ? (
            <ForumTagEmoji
              emojiId={emojiId ?? null}
              emojiName={emojiUnicode ?? null}
              size={24}
            />
          ) : null)}
        <Box gap={0.25} style={{ flex: 1, minWidth: 0 }}>
          <Typography
            level="body-sm"
            weight={600}
            numberOfLines={1}
            textColor={dashed ? "secondary" : undefined}
          >
            {title}
          </Typography>
          {description ? (
            <Typography level="body-xs" textColor="muted" numberOfLines={1}>
              {description}
            </Typography>
          ) : null}
        </Box>
      </Box>
      {selected ? (
        <Box
          p={0.25}
          style={{
            position: "absolute",
            top: -6,
            right: -6,
            borderRadius: 999,
            backgroundColor: theme.colors.primary,
          }}
        >
          <CheckIcon size={12} weight="bold" color={onPrimaryColor} />
        </Box>
      ) : null}
    </Pressable>
  );
};
