import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { formatColor } from "@mutualzz/ui-core";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

const CHIP_BORDER_ALPHA = 28;
const CHIP_ACTIVE_ALPHA = 9;

export function FieldBody({ children }: { children: ReactNode }) {
  return <View style={styles.fieldBody}>{children}</View>;
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { theme } = useTheme();

  return (
    <Box style={styles.chips}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              styles.chip,
              {
                borderColor: active
                  ? theme.colors.primary
                  : formatColor(theme.typography.colors.muted, {
                      alpha: CHIP_BORDER_ALPHA,
                      format: "hexa",
                    }),
                backgroundColor: active
                  ? formatColor(theme.colors.primary, {
                      alpha: CHIP_ACTIVE_ALPHA,
                      format: "hexa",
                    })
                  : "transparent",
              },
            ]}
          >
            <Typography
              level="body-xs"
              weight={active ? "bold" : undefined}
              style={{
                color: active
                  ? theme.colors.primary
                  : theme.typography.colors.muted,
              }}
            >
              {option.label}
            </Typography>
          </Pressable>
        );
      })}
    </Box>
  );
}

const styles = StyleSheet.create({
  fieldBody: {
    padding: 14,
    gap: 10,
  },
  chips: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
  },
});
