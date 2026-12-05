import { Button } from "@components/Button";
import { useEmojiPickerPage } from "@components/Expression/EmojiPickerPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { resolveQuickReactionKey } from "@utils/quickReactionEmojis";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, Text } from "react-native";

const SLOT_INDEXES = [0, 1, 2];

const QuickReactionSlot = observer(
  ({
    value,
    label,
    onChange,
  }: {
    value: string | undefined;
    label: string;
    onChange: (key: string) => void;
  }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("settings");
    const { close } = useSheetPage();
    const openEmojiPicker = useEmojiPickerPage();
    const item = resolveQuickReactionKey(value, app);

    const choose = () =>
      openEmojiPicker(t("composer.quickReactions"), {
        onSelectEmoji: (emoji, skinTone) => {
          onChange(`${emoji.unified}:${skinTone ?? ""}`);
          void close();
        },
        onSelectCustomEmoji: (expression) => {
          onChange(`custom:${expression.id}`);
          void close();
        },
      });

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={choose}
        style={[
          styles.slot,
          {
            borderColor: formatColor(theme.colors.neutral, {
              alpha: 30,
              format: "hexa",
            }),
            backgroundColor: theme.colors.surface,
          },
        ]}
      >
        {item?.kind === "standard" ? (
          <Text style={styles.unicode}>{item.unicode}</Text>
        ) : item?.kind === "custom" ? (
          <Image
            source={{ uri: item.url }}
            accessibilityLabel={item.title}
            style={styles.customEmoji}
          />
        ) : (
          <Typography level="body-sm" textColor="muted">
            +
          </Typography>
        )}
      </Pressable>
    );
  },
);

export const QuickReactionEmojiSlots = observer(
  ({
    value,
    onChange,
  }: {
    value: string[];
    onChange: (value: string[]) => void;
  }) => {
    const { t } = useTranslation("settings");

    const setSlot = (index: number, key: string) => {
      const next = SLOT_INDEXES.map((slotIndex) => {
        if (slotIndex === index) return key;
        const existing = value[slotIndex];
        return typeof existing === "string" && existing.length > 0
          ? existing
          : null;
      }).filter((entry): entry is string => entry != null);

      onChange(next);
    };

    return (
      <Box style={styles.container}>
        <Box style={styles.row}>
          {SLOT_INDEXES.map((index) => (
            <QuickReactionSlot
              key={index}
              value={value[index]}
              label={t("composer.quickReactionSlot", { index: index + 1 })}
              onChange={(key) => setSlot(index, key)}
            />
          ))}
          <Button
            variant="plain"
            size="sm"
            disabled={value.length === 0}
            onPress={() => onChange([])}
          >
            {t("composer.clearQuickReactions")}
          </Button>
        </Box>
        <Typography level="body-xs" textColor="muted">
          {t("composer.quickReactionsDescription")}
        </Typography>
      </Box>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  slot: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  unicode: {
    fontSize: 22,
  },
  customEmoji: {
    width: 24,
    height: 24,
    borderRadius: 4,
  },
});
