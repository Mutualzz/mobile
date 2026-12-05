import {
  useScaledMentionBadgeStyle,
  useScaledSquareSize,
} from "@utils/accessibilityLayout";
import { createColor, formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { StyleProp, ViewStyle } from "react-native";

interface Props {
  mentionCount: number;
  unread: boolean;
  style?: StyleProp<ViewStyle>;
}

export const UnreadIndicator = ({ mentionCount, unread, style }: Props) => {
  const { theme } = useTheme();
  const mentionBadgeStyle = useScaledMentionBadgeStyle();
  const unreadDotSize = useScaledSquareSize(8);

  if (mentionCount > 0) {
    const onDangerColor = formatColor(theme.typography.colors.primary, {
      negate: createColor(theme.colors.danger).isLight(),
    });

    return (
      <Box
        style={[
          {
            ...mentionBadgeStyle,
            borderRadius: 9999,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: theme.colors.danger,
          },
          style,
        ]}
      >
        <Typography
          level="label-xs"
          style={{ color: onDangerColor, fontSize: 10 }}
        >
          {mentionCount > 99 ? "99+" : mentionCount}
        </Typography>
      </Box>
    );
  }

  if (!unread) return null;

  return (
    <Box
      style={[
        {
          width: unreadDotSize,
          height: unreadDotSize,
          borderRadius: 9999,
          flexShrink: 0,
          backgroundColor: theme.typography.colors.primary,
        },
        style,
      ]}
    />
  );
};
