import { useTheme } from "@mutualzz/ui-native";
import { StyleSheet, View } from "react-native";

const DIRTY_DOT_SIZE = 6;

export const DirtyDot = () => {
  const { theme } = useTheme();
  return (
    <View style={[styles.dot, { backgroundColor: theme.colors.warning }]} />
  );
};

const styles = StyleSheet.create({
  dot: {
    width: DIRTY_DOT_SIZE,
    height: DIRTY_DOT_SIZE,
    borderRadius: DIRTY_DOT_SIZE / 2,
  },
});
