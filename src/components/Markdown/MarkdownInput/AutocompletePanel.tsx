import { monospaceFontFamily } from "@components/Markdown/components/CodeBlock";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import { useScaledAutocompleteMaxHeight } from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet } from "react-native";

export const AutocompletePanel = observer(
  ({ title, children }: { title: string; children: ReactNode }) => {
    const app = useAppStore();
    const autocompleteMaxHeight = useScaledAutocompleteMaxHeight();

    return (
      <Paper
        variant="elevation"
        elevation={app.settings?.preferEmbossed ? 3 : 1}
        style={[styles.panel, { maxHeight: autocompleteMaxHeight }]}
      >
        <Typography level="body-xs" textColor="secondary" style={styles.title}>
          {title}
        </Typography>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Box style={styles.rows}>{children}</Box>
        </ScrollView>
      </Paper>
    );
  },
);

interface RowProps {
  start: ReactNode;
  end?: ReactNode;
  accessibilityLabel?: string;
  onPress: () => void;
}

export const AutocompleteRow = ({
  start,
  end,
  accessibilityLabel,
  onPress,
}: RowProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    onPress={onPress}
  >
    {({ pressed }) => (
      <Paper variant="elevation" elevation={pressed ? 3 : 1} style={styles.row}>
        <Box style={styles.rowStart}>{start}</Box>
        {end ? <Box style={styles.rowEnd}>{end}</Box> : null}
      </Paper>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: "100%",
    marginBottom: 6,
    zIndex: 20,
    borderRadius: 8,
    padding: 8,
    overflow: "hidden",
  },
  title: {
    fontFamily: monospaceFontFamily,
    marginBottom: 10,
  },
  rows: {
    gap: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  rowStart: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
    minWidth: 0,
  },
  rowEnd: {
    flexShrink: 1,
    maxWidth: "55%",
    alignItems: "flex-end",
  },
});
