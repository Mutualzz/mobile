import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { CaretDownIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const faqKeys = ["report", "appeal", "delete", "block"] as const;

type FaqKey = (typeof faqKeys)[number];

export const SupportFaq = () => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const [openKeys, setOpenKeys] = useState<Set<FaqKey>>(new Set());
  const tint = formatColor(theme.typography.colors.primary, {
    alpha: 6,
    format: "hexa",
  });

  const toggle = (key: FaqKey) =>
    setOpenKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <View style={styles.list}>
      {faqKeys.map((key) => {
        const open = openKeys.has(key);
        return (
          <View key={key} style={[styles.item, { backgroundColor: tint }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => toggle(key)}
              style={styles.question}
            >
              <Typography level="body-md" weight={600} style={styles.flex}>
                {t(`support.faqItems.${key}.q`)}
              </Typography>
              <CaretDownIcon
                size={16}
                weight="bold"
                color={String(theme.typography.colors.muted)}
                style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}
              />
            </Pressable>
            {open ? (
              <View style={styles.answer}>
                <Typography level="body-sm" textColor="secondary">
                  {t(`support.faqItems.${key}.a`)}
                </Typography>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  item: {
    borderRadius: 12,
  },
  question: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  flex: {
    flex: 1,
  },
  answer: {
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
});
