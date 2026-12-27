import { Paper } from "@components/Paper";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { UnreadIndicator } from "@components/UnreadIndicator";
import type { ComponentType, ReactNode } from "react";
import type { IconProps } from "phosphor-react-native";
import { Pressable } from "react-native";

interface Props {
  icon: ComponentType<IconProps>;
  label: string;
  active: boolean;
  unread?: boolean;
  dimmed?: boolean;
  iconWeight?: IconProps["weight"];
  trailing?: ReactNode;
  accessibilityHint?: string;
  onPress: () => void;
}

export const SidebarNavRow = ({
  icon: RowIcon,
  label,
  active,
  unread = false,
  dimmed = false,
  iconWeight = "fill",
  trailing,
  accessibilityHint,
  onPress,
}: Props) => {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected: active }}
      style={dimmed && !active ? { opacity: 0.5 } : undefined}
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
        color={active ? theme.typography.colors.primary : undefined}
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
            size={14}
            weight={iconWeight}
          />
          <Typography
            level="label-sm"
            textColor="secondary"
            truncate="single"
            style={{
              fontWeight: unread || active ? "700" : "600",
              flexShrink: 1,
            }}
          >
            {label}
          </Typography>
        </Box>
        <Box style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          {trailing}
          <UnreadIndicator mentionCount={0} unread={unread && !active} />
        </Box>
      </Paper>
    </Pressable>
  );
};
