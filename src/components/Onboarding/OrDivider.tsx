import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { StyleSheet, View } from "react-native";

export const OrDivider = ({ label }: { label: string }) => {
  const { theme } = useTheme();
  const lineColor = formatColor(theme.typography.colors.muted, {
    alpha: 40,
    format: "hexa",
  });

  return (
    <View style={styles.row} accessibilityRole="text">
      <View style={[styles.line, { backgroundColor: lineColor }]} />
      <Typography level="body-sm" textColor="muted">
        {label}
      </Typography>
      <View style={[styles.line, { backgroundColor: lineColor }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
});
