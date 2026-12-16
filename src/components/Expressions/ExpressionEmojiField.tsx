import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import type { Snowflake } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { observer } from "mobx-react-lite";
import { SmileyIcon, XIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet } from "react-native";

export interface ExpressionEmojiValue {
  emojiId: Snowflake | null;
  emojiName: string | null;
}

const CUSTOM_EMOJI_TAG = /^\d{5,}$/;

export const emojiValueFromTag = (
  tag: string | null | undefined,
): ExpressionEmojiValue | null => {
  if (!tag) return null;
  return CUSTOM_EMOJI_TAG.test(tag)
    ? { emojiId: tag, emojiName: null }
    : { emojiId: null, emojiName: tag };
};

interface Props {
  pickerKey: string;
  label: string;
  caption?: string;
  value: ExpressionEmojiValue | null;
  onChange: (value: ExpressionEmojiValue | null) => void;
}

export const ExpressionEmojiField = observer(
  ({ pickerKey, label, caption, value, onChange }: Props) => {
    const { t } = useTranslation("common");
    const { theme } = useTheme();
    const openPicker = useExpressionPickerPage();
    const hasValue = Boolean(value?.emojiId || value?.emojiName);

    const pick = () =>
      openPicker(
        pickerKey,
        {
          onSelectEmoji: (emoji: PickerEmoji, skinTone: SkinTone) => {
            const unified =
              (skinTone && emoji.skinVariations?.[skinTone]?.unified) ||
              emoji.unified;
            onChange({ emojiId: null, emojiName: unifiedToEmoji(unified) });
          },
          onSelectCustomEmoji: (expression: Expression) =>
            onChange({ emojiId: expression.id, emojiName: null }),
          onSelectGif: () => undefined,
          onSelectSticker: () => undefined,
          customEmojiFilter: () => true,
        },
        "emoji",
        { emojiOnly: true },
      );

    return (
      <Box gap={1.5}>
        <Typography weight={500} level="body-sm">
          {label}
        </Typography>
        <Box gap={2} style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={pick}
            style={[
              styles.picker,
              { borderColor: theme.typography.colors.muted },
            ]}
          >
            {hasValue ? (
              <ForumTagEmoji
                emojiId={value?.emojiId ?? null}
                emojiName={value?.emojiName ?? null}
                size={24}
              />
            ) : (
              <SmileyIcon
                size={24}
                weight="fill"
                color={theme.typography.colors.muted}
              />
            )}
          </Pressable>
          {hasValue && (
            <IconButton
              padding={6}
              accessibilityLabel={t("clear")}
              onPress={() => onChange(null)}
            >
              <XIcon size={16} />
            </IconButton>
          )}
        </Box>
        {caption && (
          <Typography level="body-xs" textColor="muted">
            {caption}
          </Typography>
        )}
      </Box>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  picker: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
