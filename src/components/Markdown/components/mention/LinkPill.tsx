import { useTheme } from "@mutualzz/ui-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";

interface Props {
  children: ReactNode;
  accessibilityLabel?: string;
  onOpen?: () => void;
  onLongPress?: () => void;
}

export const LinkPill = ({
  children,
  accessibilityLabel,
  onOpen,
  onLongPress,
}: Props) => {
  const { theme } = useTheme();
  const isPressable = !!onOpen;

  return (
    <Pressable
      accessibilityRole={isPressable ? "link" : undefined}
      accessibilityLabel={accessibilityLabel}
      disabled={!isPressable && !onLongPress}
      onPress={onOpen}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: `${theme.colors.info}${pressed && isPressable ? "66" : "22"}`,
        },
      ]}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    overflow: "hidden",
  },
});
