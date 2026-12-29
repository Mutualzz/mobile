import type { OverwriteState } from "@mutualzz/client";
import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import type { IconProps } from "phosphor-react-native";
import type { ComponentType } from "react";
import { Pressable, StyleSheet } from "react-native";

const ACTIVE_ALPHA = 13;
const INACTIVE_ALPHA = 33;

interface PermissionStateButtonProps {
  state: OverwriteState;
  active: boolean;
  Icon: ComponentType<IconProps>;
  accessibilityLabel: string;
  disabled?: boolean;
  onPress: () => void;
}

export const PermissionStateButton = ({
  state,
  active,
  Icon,
  accessibilityLabel,
  disabled = false,
  onPress,
}: PermissionStateButtonProps) => {
  const { theme } = useTheme();
  const toggleSize = useScaledSquareSize(28);
  const color =
    state === "allow"
      ? theme.colors.success
      : state === "deny"
        ? theme.colors.danger
        : theme.typography.colors.muted;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.button,
        {
          width: toggleSize,
          height: toggleSize,
          borderColor: active
            ? color
            : formatColor(color, { alpha: INACTIVE_ALPHA, format: "hexa" }),
          backgroundColor: active
            ? formatColor(color, { alpha: ACTIVE_ALPHA, format: "hexa" })
            : "transparent",
        },
      ]}
    >
      <Icon size={14} weight="bold" color={active ? color : undefined} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
