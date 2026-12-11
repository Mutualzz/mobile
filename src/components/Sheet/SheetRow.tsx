import { formatColor } from "@mutualzz/ui-core";
import { Switch, Typography, useTheme } from "@mutualzz/ui-native";
import {
  CaretRightIcon,
  CheckIcon,
  type IconProps,
  type IconWeight,
} from "phosphor-react-native";
import type { ComponentType, ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type AccessibilityRole,
  type AccessibilityState,
} from "react-native";
import { UserDisplayName } from "@components/User/UserDisplayName";
import type { APIDisplayNameStyle } from "@mutualzz/types";

const ROW_ICON_SIZE = 20;
const START_SLOT_SIZE = 24;
const PRESSED_ALPHA = 8;
const DISABLED_OPACITY = 0.45;

interface SheetRowProps {
  label: string;
  labelNode?: ReactNode;
  labelNameStyle?: APIDisplayNameStyle | null;
  labelUserId?: string | null;
  description?: string;
  descriptionNode?: ReactNode;
  start?: ReactNode;
  icon?: ComponentType<IconProps>;
  iconWeight?: IconWeight;
  caret?: boolean;
  checked?: boolean;
  selectionRole?: "radio" | "checkbox";
  switchValue?: boolean;
  end?: ReactNode;
  danger?: boolean;
  warning?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}

export function SheetRow({
  label,
  labelNode,
  labelNameStyle,
  labelUserId,
  description,
  descriptionNode,
  start,
  icon: Icon,
  iconWeight = "fill",
  caret = false,
  checked,
  selectionRole,
  switchValue,
  end,
  danger = false,
  warning = false,
  disabled = false,
  accessibilityLabel,
  onPress,
}: SheetRowProps) {
  const { theme } = useTheme();
  const labelColor = danger
    ? theme.colors.danger
    : warning
      ? theme.colors.warning
      : theme.typography.colors.primary;
  const pressedColor = formatColor(theme.colors.primary, {
    alpha: PRESSED_ALPHA,
    format: "hexa",
  });
  const isSwitch = switchValue !== undefined;
  const isSelectable = selectionRole !== undefined || checked !== undefined;
  const isInteractive = Boolean(onPress);
  const isDisabled = disabled || !isInteractive;

  const accessibilityRole: AccessibilityRole = isSwitch
    ? "switch"
    : (selectionRole ?? (isInteractive ? "button" : "text"));
  const accessibilityState: AccessibilityState = {
    disabled: isInteractive ? disabled : undefined,
    ...(isSwitch ? { checked: switchValue } : null),
    ...(isSelectable && !isSwitch ? { checked: Boolean(checked) } : null),
  };
  const spokenLabel =
    accessibilityLabel ?? [label, description].filter(Boolean).join(", ");

  const renderEnd = () => {
    if (end !== undefined) return end;
    if (isSwitch) {
      return (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Switch checked={switchValue} />
        </View>
      );
    }
    if (isSelectable) {
      return checked ? (
        <CheckIcon size={ROW_ICON_SIZE} weight="bold" color={labelColor} />
      ) : null;
    }
    if (caret) {
      return (
        <CaretRightIcon
          size={ROW_ICON_SIZE}
          weight="bold"
          color={theme.typography.colors.muted}
        />
      );
    }
    if (Icon) {
      return (
        <Icon size={ROW_ICON_SIZE} weight={iconWeight} color={labelColor} />
      );
    }
    return null;
  };

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityState}
      accessibilityLabel={spokenLabel}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed ? { backgroundColor: pressedColor } : null,
        disabled ? styles.disabled : null,
      ]}
    >
      {start ? <View style={styles.startSlot}>{start}</View> : null}
      <View style={styles.textBlock}>
        {labelNode ?? (
          <UserDisplayName
            userId={labelUserId}
            nameStyle={labelNameStyle}
            fallbackColor={labelColor}
            level="body-md"
            weight={checked ? 600 : undefined}
            style={{ color: labelColor }}
          >
            {label}
          </UserDisplayName>
        )}
        {descriptionNode ??
          (description ? (
            <Typography level="body-xs" textColor="muted">
              {description}
            </Typography>
          ) : null)}
      </View>
      {renderEnd()}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  disabled: {
    opacity: DISABLED_OPACITY,
  },
  startSlot: {
    minWidth: START_SLOT_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  textBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
