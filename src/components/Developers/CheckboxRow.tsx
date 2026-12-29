import { Box, Checkbox, Typography } from "@mutualzz/ui-native";
import { Pressable } from "react-native";

interface Props {
  title: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export const CheckboxRow = ({
  title,
  description,
  checked,
  disabled = false,
  onChange,
}: Props) => (
  <Pressable
    accessibilityRole="checkbox"
    accessibilityLabel={[title, description].filter(Boolean).join(", ")}
    accessibilityState={{ checked, disabled }}
    disabled={disabled}
    onPress={() => onChange(!checked)}
  >
    <Box
      flexDirection="row"
      alignItems="center"
      gap={3}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Box
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Checkbox checked={checked} />
      </Box>
      <Box flex={1} minWidth={0} gap={0.5}>
        <Typography level="body-md">{title}</Typography>
        {description ? (
          <Typography level="body-sm" textColor="muted">
            {description}
          </Typography>
        ) : null}
      </Box>
    </Box>
  </Pressable>
);
