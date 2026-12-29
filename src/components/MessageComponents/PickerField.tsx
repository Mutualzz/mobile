import {
  Box,
  CircularProgress,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { CaretDownIcon } from "phosphor-react-native";
import type { ReactNode } from "react";
import { Pressable } from "react-native";

export const PICKER_MAX_WIDTH = 320;

interface Props {
  text: string;
  label?: string;
  icon?: ReactNode;
  isFilled?: boolean;
  isLoading?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export const PickerField = ({
  text,
  label,
  icon,
  isFilled,
  isLoading,
  disabled,
  onPress,
}: Props) => {
  const { theme } = useTheme();
  const isDisabled = disabled || isLoading;

  return (
    <Pressable
      disabled={isDisabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label && label !== text ? `${label}, ${text}` : text}
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 0,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: `${theme.typography.colors.muted}40`,
        backgroundColor: pressed ? theme.colors.surface : "transparent",
        opacity: isDisabled ? 0.5 : 1,
      })}
    >
      <Box p={2.5} gap={2} flexDirection="row" alignItems="center">
        {icon}
        <Typography
          level="body-sm"
          textColor={isFilled ? "primary" : "muted"}
          truncate="single"
          style={{ flex: 1 }}
        >
          {text}
        </Typography>
        {isLoading ? (
          <CircularProgress size={16} />
        ) : (
          <CaretDownIcon
            size={16}
            weight="bold"
            color={theme.typography.colors.muted}
          />
        )}
      </Box>
    </Pressable>
  );
};
