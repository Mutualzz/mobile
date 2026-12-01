import { Paper } from "@components/Paper";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import type { ComponentType } from "react";
import type { IconProps } from "phosphor-react-native";
import { Pressable } from "react-native";

interface Props {
  icon: ComponentType<IconProps>;
  label: string;
  active: boolean;
  unread?: boolean;
  onPress: () => void;
}

export const SidebarNavRow = ({
  icon: RowIcon,
  label,
  active,
  unread = false,
  onPress,
}: Props) => {
  const { theme } = useTheme();
  const unreadDotSize = useScaledSquareSize(8);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
    >
      <Paper
        style={{
          marginLeft: 8,
          marginTop: 1,
          marginBottom: 1,
          paddingHorizontal: 8,
          paddingVertical: 4,
          marginRight: 16,
          borderRadius: 6,
          alignItems: "center",
          justifyContent: "space-between",
          flexDirection: "row",
          minHeight: 30,
        }}
        variant={active ? "soft" : "plain"}
        surfaceRole={active && theme.backgroundImageUrl ? "card" : undefined}
        elevation={0}
      >
        <Box
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          <RowIcon
            color={theme.typography.colors.secondary}
            size={13}
            weight="fill"
          />
          <Typography
            textColor="secondary"
            truncate="single"
            style={{
              fontSize: 14,
              fontWeight: unread || active ? "700" : "500",
              flexShrink: 1,
            }}
          >
            {label}
          </Typography>
        </Box>
        {unread && !active && (
          <Box
            style={{
              width: unreadDotSize,
              height: unreadDotSize,
              borderRadius: 9999,
              backgroundColor: theme.typography.colors.primary,
            }}
          />
        )}
      </Paper>
    </Pressable>
  );
};
