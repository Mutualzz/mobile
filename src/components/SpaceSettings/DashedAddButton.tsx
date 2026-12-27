import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { formatColor } from "@mutualzz/ui-core";
import { PlusIcon } from "phosphor-react-native";
import { Pressable } from "react-native";

interface Props {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}

export function DashedAddButton({ label, disabled, onPress }: Props) {
  const { theme } = useTheme();
  const color = theme.typography.colors.secondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: disabled ? 0.5 : pressed ? 0.7 : 1 })}
    >
      <Box
        p={2}
        gap={1}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1,
          borderStyle: "dashed",
          borderRadius: 12,
          borderColor: formatColor(theme.typography.colors.primary, {
            alpha: 30,
            format: "hexa",
          }),
        }}
      >
        <PlusIcon size={16} color={color} weight="bold" />
        <Typography level="body-sm" weight={600} textColor="secondary">
          {label}
        </Typography>
      </Box>
    </Pressable>
  );
}
