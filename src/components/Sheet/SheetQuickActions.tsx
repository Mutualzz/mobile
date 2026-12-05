import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { IconProps } from "phosphor-react-native";
import type { ComponentType } from "react";
import { Pressable, StyleSheet } from "react-native";

const TILE_SIZE = 52;
const TILE_ICON_SIZE = 24;
const TILE_ALPHA = 8;
const PRESSED_ALPHA = 16;

export interface SheetQuickAction {
  key: string;
  label: string;
  Icon: ComponentType<IconProps>;
  onPress: () => void;
  disabled?: boolean;
}

interface SheetQuickActionsProps {
  actions: SheetQuickAction[];
}

export function SheetQuickActions({ actions }: SheetQuickActionsProps) {
  if (actions.length === 0) return null;

  return (
    <Box style={styles.strip}>
      {actions.map((action) => (
        <SheetQuickActionTile key={action.key} action={action} />
      ))}
    </Box>
  );
}

function SheetQuickActionTile({ action }: { action: SheetQuickAction }) {
  const { theme } = useTheme();
  const { Icon, label, onPress, disabled = false } = action;
  const tileColor = formatColor(theme.colors.primary, {
    alpha: TILE_ALPHA,
    format: "hexa",
  });
  const pressedColor = formatColor(theme.colors.primary, {
    alpha: PRESSED_ALPHA,
    format: "hexa",
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.action, disabled ? styles.disabled : null]}
    >
      {({ pressed }) => (
        <>
          <Box
            style={[
              styles.tile,
              { backgroundColor: pressed ? pressedColor : tileColor },
            ]}
          >
            <Icon
              size={TILE_ICON_SIZE}
              weight="fill"
              color={theme.typography.colors.primary}
            />
          </Box>
          <Typography
            level="body-xs"
            weight={600}
            truncate="single"
            style={styles.label}
          >
            {label}
          </Typography>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  action: {
    flex: 1,
    maxWidth: 80,
    alignItems: "center",
    gap: 8,
  },
  disabled: {
    opacity: 0.45,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    textAlign: "center",
  },
});
