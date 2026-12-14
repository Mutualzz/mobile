import { Twemoji } from "@components/emojis/Twemoji";
import { useExpressionPickerSheet } from "@components/Expression/ExpressionPicker";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import type { APISpaceTrait, APITypingEmoji } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import {
  SPACE_TRAIT_LIMIT,
  SPACE_TRAIT_MAX_LENGTH,
} from "@mutualzz/validators";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import {
  buildUnifiedWithSkinTone,
  unifiedToEmoji,
} from "@utils/emojis/unified";
import { canPickTypingEmoji, typingExpressionUrl } from "@utils/typingEmojis";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { SmileyIcon, XIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable } from "react-native";
import { SpaceProfileField } from "./SpaceProfileField";

const EMOJI_SIZE = 18;
const EMOJI_BUTTON_SIZE = 32;

export const duplicateTraitTexts = (traits: APISpaceTrait[]) => {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const trait of traits) {
    const key = trait.text.trim().toLowerCase();
    if (!key) continue;
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  return duplicates;
};

const toExpressionSlot = (expression: Expression): APITypingEmoji => ({
  type: "expression",
  id: expression.id,
  name: expression.name,
  animated: expression.animated,
  assetHash: expression.assetHash,
  spaceId: expression.spaceId ?? null,
});

interface TraitSlotProps {
  text: string;
  emoji: APITypingEmoji | null;
  placeholder?: string;
  invalid?: boolean;
  disabled?: boolean;
  emojiLabel: string;
  removeLabel?: string;
  emojiFilter: (expression: Expression) => boolean;
  onTextChange: (text: string) => void;
  onEmojiChange: (emoji: APITypingEmoji | null) => void;
  onCommit?: () => void;
  onRemove?: () => void;
}

const TraitSlot = ({
  text,
  emoji,
  placeholder,
  invalid,
  disabled,
  emojiLabel,
  removeLabel,
  emojiFilter,
  onTextChange,
  onEmojiChange,
  onCommit,
  onRemove,
}: TraitSlotProps) => {
  const { theme } = useTheme();
  const openExpressionPicker = useExpressionPickerSheet();
  const expressionUrl = emoji ? typingExpressionUrl(emoji) : null;

  const openEmojiPicker = () => {
    Keyboard.dismiss();
    openExpressionPicker(
      null,
      {
        onSelectEmoji: (pickedEmoji, skinTone) =>
          onEmojiChange({
            type: "unicode",
            value: unifiedToEmoji(
              buildUnifiedWithSkinTone(pickedEmoji.unified, skinTone),
            ),
          }),
        onSelectCustomEmoji: (expression) =>
          onEmojiChange(toExpressionSlot(expression)),
        onSelectGif: () => undefined,
        onSelectSticker: () => undefined,
        customEmojiFilter: emojiFilter,
      },
      { emojiOnly: true },
    );
  };

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={0.5}
      pl={0.5}
      pr={onRemove ? 0.5 : 2}
      style={{
        minHeight: 40,
        borderRadius: 9999,
        borderWidth: 1,
        borderColor: invalid
          ? theme.colors.danger
          : formatColor(theme.colors.neutral, { alpha: 12, format: "hexa" }),
        backgroundColor: formatColor(theme.colors.neutral, {
          alpha: 4,
          format: "hexa",
        }),
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={emojiLabel}
        onPress={openEmojiPicker}
        onLongPress={() => onEmojiChange(null)}
        disabled={disabled}
        style={{
          width: EMOJI_BUTTON_SIZE,
          height: EMOJI_BUTTON_SIZE,
          borderRadius: 9999,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {expressionUrl ? (
          <Image
            source={{ uri: expressionUrl }}
            style={{ width: EMOJI_SIZE, height: EMOJI_SIZE }}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        ) : emoji?.type === "unicode" ? (
          <Twemoji value={emoji.value} size={EMOJI_SIZE} />
        ) : (
          <SmileyIcon
            size={EMOJI_SIZE}
            weight="fill"
            color={theme.typography.colors.muted}
          />
        )}
      </Pressable>
      <Box style={{ flex: 1, minWidth: 0 }}>
        <InputDefault
          fullWidth
          variant="plain"
          value={text}
          placeholder={placeholder}
          maxLength={SPACE_TRAIT_MAX_LENGTH}
          editable={!disabled}
          onChangeText={onTextChange}
          onBlur={onCommit}
          onSubmitEditing={onCommit}
          returnKeyType="done"
          style={{ backgroundColor: "transparent" }}
        />
      </Box>
      {onRemove && removeLabel ? (
        <IconButton
          padding={8}
          size={12}
          variant="plain"
          color="neutral"
          accessibilityLabel={removeLabel}
          onPress={onRemove}
          disabled={disabled}
          style={{ borderRadius: 9999 }}
        >
          <XIcon weight="bold" />
        </IconButton>
      ) : null}
    </Box>
  );
};

interface Props {
  space: Space;
  traits: APISpaceTrait[];
  onChange: (traits: APISpaceTrait[]) => void;
  disabled?: boolean;
}

export const SpaceTraitsField = observer(
  ({ space, traits, onChange, disabled }: Props) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const [newText, setNewText] = useState("");
    const [newEmoji, setNewEmoji] = useState<APITypingEmoji | null>(null);

    const joinedSpaceIds = app.spaces.all.map((joinedSpace) => joinedSpace.id);
    const emojiFilter = (expression: Expression) =>
      canPickTypingEmoji(
        app.account?.id ?? "",
        expression,
        space.id,
        space.members.me,
        joinedSpaceIds,
      );

    const duplicates = duplicateTraitTexts(
      newText.trim() ? [...traits, { text: newText, emoji: newEmoji }] : traits,
    );
    const isDuplicate = (text: string) =>
      duplicates.has(text.trim().toLowerCase());

    const updateTrait = (index: number, patch: Partial<APISpaceTrait>) => {
      const next = [...traits];
      next[index] = { ...next[index], ...patch };
      onChange(next);
    };

    const dropIfEmpty = (index: number) => {
      if (traits[index]?.text.trim()) return;
      onChange(traits.filter((_, i) => i !== index));
    };

    const commitNewTrait = () => {
      const text = newText.trim();
      if (!text || isDuplicate(text) || traits.length >= SPACE_TRAIT_LIMIT)
        return;
      onChange([...traits, { text, emoji: newEmoji }]);
      setNewText("");
      setNewEmoji(null);
    };

    return (
      <SpaceProfileField
        label={t("profile.traits")}
        description={t("profile.traitsHint")}
        count={{ value: traits.length, max: SPACE_TRAIT_LIMIT }}
      >
        <Box gap={1.5}>
          {traits.map((trait, index) => (
            <TraitSlot
              key={index}
              text={trait.text}
              emoji={trait.emoji}
              invalid={isDuplicate(trait.text)}
              disabled={disabled}
              emojiLabel={t("profile.traitEmoji")}
              removeLabel={t("profile.removeTrait", { text: trait.text })}
              emojiFilter={emojiFilter}
              onTextChange={(text) => updateTrait(index, { text })}
              onEmojiChange={(emoji) => updateTrait(index, { emoji })}
              onCommit={() => dropIfEmpty(index)}
              onRemove={() => onChange(traits.filter((_, i) => i !== index))}
            />
          ))}
          {traits.length < SPACE_TRAIT_LIMIT ? (
            <TraitSlot
              text={newText}
              emoji={newEmoji}
              placeholder={t("profile.traitPlaceholder")}
              invalid={isDuplicate(newText)}
              disabled={disabled}
              emojiLabel={t("profile.traitEmoji")}
              emojiFilter={emojiFilter}
              onTextChange={setNewText}
              onEmojiChange={setNewEmoji}
              onCommit={commitNewTrait}
            />
          ) : null}
        </Box>
        {duplicates.size > 0 ? (
          <Typography level="body-xs" color="danger" variant="plain">
            {t("profile.traitDuplicate")}
          </Typography>
        ) : null}
      </SpaceProfileField>
    );
  },
);
