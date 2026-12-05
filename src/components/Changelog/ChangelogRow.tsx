import { formatColor } from "@mutualzz/ui-core";
import type { APIChangelog } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import { SparkleIcon } from "phosphor-react-native";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { ChangelogVersionPills } from "./ChangelogVersionPills";

interface ChangelogRowProps {
  changelog: APIChangelog;
  newLabel?: string;
  onPress: () => void;
}

export const ChangelogRow = ({
  changelog,
  newLabel,
  onPress,
}: ChangelogRowProps) => {
  const { theme } = useTheme();
  const primary = formatColor(theme.colors.primary);
  const pressedFill = formatColor(theme.typography.colors.primary, {
    alpha: 8,
    format: "hexa",
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[changelog.title, newLabel]
        .filter(Boolean)
        .join(", ")}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed ? { backgroundColor: pressedFill } : null,
      ]}
    >
      {changelog.imageUrl ? (
        <Image source={{ uri: changelog.imageUrl }} style={styles.thumb} />
      ) : (
        <View
          style={[
            styles.thumb,
            styles.thumbIcon,
            {
              backgroundColor: formatColor(theme.typography.colors.primary, {
                alpha: 8,
                format: "hexa",
              }),
            },
          ]}
        >
          <SparkleIcon
            size={19}
            color={formatColor(theme.typography.colors.primary)}
          />
        </View>
      )}
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <Typography
            level="body-sm"
            weight={600}
            truncate="single"
            style={styles.title}
          >
            {changelog.title}
          </Typography>
          {newLabel ? (
            <View
              style={[
                styles.newPill,
                {
                  backgroundColor: formatColor(theme.colors.primary, {
                    alpha: 16,
                    format: "hexa",
                  }),
                },
              ]}
            >
              <Typography
                level="body-xs"
                weight={700}
                style={{ color: primary }}
              >
                {newLabel}
              </Typography>
            </View>
          ) : null}
        </View>
        <View style={styles.metaRow}>
          <Typography level="body-xs" textColor="muted">
            {dayjs(changelog.publishedAt).format("MMM D, YYYY")}
          </Typography>
          <ChangelogVersionPills changelog={changelog} />
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 12,
    minWidth: 0,
  },
  thumb: {
    width: 56,
    height: 40,
    borderRadius: 10,
  },
  thumbIcon: {
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: "100%",
  },
  title: {
    flexShrink: 1,
  },
  newPill: {
    flexShrink: 0,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
});
