import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState, type PropsWithChildren, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const isTextOnly = (children: ReactNode) =>
  typeof children === "string" ||
  (Array.isArray(children) &&
    children.every((child) => typeof child === "string"));

export const Spoiler = observer(({ children }: PropsWithChildren) => {
  const app = useAppStore();
  const { t } = useTranslation("common");
  const revealAll = app.settings?.revealAllSpoilers ?? false;
  const [revealed, setRevealed] = useState(revealAll);
  const isRevealed = revealed || revealAll;

  const content = isTextOnly(children) ? (
    <Typography level="body-sm">{children}</Typography>
  ) : (
    children
  );

  if (isRevealed) {
    return <View style={styles.revealed}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("markdown.spoiler")}
      onPress={() => setRevealed(true)}
      style={styles.pressable}
    >
      {({ pressed }) => (
        <Paper
          variant="elevation"
          elevation={pressed ? (app.settings?.preferEmbossed ? 3 : 1) : 5}
          style={styles.cover}
        >
          <View
            style={styles.hidden}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {content}
          </View>
        </Paper>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  pressable: {
    alignSelf: "flex-start",
  },
  cover: {
    borderRadius: 4,
    paddingHorizontal: 2,
  },
  hidden: {
    opacity: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  revealed: {
    alignSelf: "flex-start",
    paddingHorizontal: 2,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
});
