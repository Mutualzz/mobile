import { IconButton } from "@components/IconButton";
import { Typography } from "@mutualzz/ui-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

export interface CustomFontRowAction {
  key: string;
  label: string;
  icon: ReactNode;
  color?: "neutral" | "danger";
  disabled?: boolean;
  onPress: () => void;
}

interface Props {
  title: string;
  titleFontFamily?: string;
  titleNote?: string;
  detail?: string;
  selected: boolean;
  selectedBackground: string;
  pressedBackground: string;
  actions?: CustomFontRowAction[];
  onSelect?: () => void;
}

export const CustomFontRow = ({
  title,
  titleFontFamily,
  titleNote,
  detail,
  selected,
  selectedBackground,
  pressedBackground,
  actions = [],
  onSelect,
}: Props) => (
  <Pressable
    accessibilityRole={onSelect ? "button" : "text"}
    accessibilityState={onSelect ? { selected } : undefined}
    accessibilityLabel={[title, titleNote, detail].filter(Boolean).join(", ")}
    disabled={!onSelect}
    onPress={onSelect}
    style={({ pressed }) => [
      styles.row,
      selected
        ? { backgroundColor: selectedBackground }
        : pressed
          ? { backgroundColor: pressedBackground }
          : null,
    ]}
  >
    <View style={styles.titleLine}>
      <Typography
        level="body-sm"
        truncate="single"
        style={[
          styles.title,
          { fontWeight: selected ? "700" : "500" },
          titleFontFamily ? { fontFamily: titleFontFamily } : null,
        ]}
      >
        {title}
      </Typography>
      {titleNote ? (
        <Typography level="body-xs" textColor="muted" style={styles.note}>
          ({titleNote})
        </Typography>
      ) : null}
    </View>
    {detail ? (
      <Typography level="body-xs" truncate="single" style={styles.detail}>
        {detail}
      </Typography>
    ) : null}
    {actions.length > 0 ? (
      <View style={styles.actions}>
        {actions.map((action) => (
          <IconButton
            key={action.key}
            size="sm"
            variant="plain"
            color={action.color}
            accessibilityLabel={action.label}
            disabled={action.disabled}
            onPress={action.onPress}
          >
            {action.icon}
          </IconButton>
        ))}
      </View>
    ) : null}
  </Pressable>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  titleLine: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "baseline",
  },
  title: {
    flexShrink: 1,
    minWidth: 0,
  },
  note: {
    marginLeft: 6,
    fontWeight: "400",
  },
  detail: {
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "50%",
    opacity: 0.55,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 0,
    marginVertical: -6,
  },
});
