import { Button } from "@components/Button";
import { Twemoji } from "@components/emojis/Twemoji";
import { useEmojiPickerPage } from "@components/Expression/EmojiPickerPage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { TypingTrio } from "@components/TypingTrio";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  MAX_TYPING_TEXT_LENGTH,
  TYPING_EMOJI_ANIMATIONS,
  type APITypingEmoji,
  type APITypingEmojis,
  type TypingEmojiAnimation,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Input, Typography, useTheme } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import {
  buildUnifiedWithSkinTone,
  unifiedToEmoji,
} from "@utils/emojis/unified";
import { canPickTypingEmoji, typingExpressionUrl } from "@utils/typingEmojis";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { SmileyIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const toExpressionSlot = (expression: Expression): APITypingEmoji => ({
  type: "expression",
  id: expression.id,
  name: expression.name,
  animated: expression.animated,
  assetHash: expression.assetHash,
  spaceId: expression.spaceId ?? null,
});

interface TypingEmojisDraft {
  typingEmojis: APITypingEmojis | null;
  typingEmojiAnimation: TypingEmojiAnimation | null;
  typingText: string | null;
}

interface SlotButtonProps {
  slot: APITypingEmoji | null;
  label: string;
  onPress: () => void;
}

const SlotButton = ({ slot, label, onPress }: SlotButtonProps) => {
  const { theme } = useTheme();
  const expressionUrl = slot ? typingExpressionUrl(slot) : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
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
      {expressionUrl ? (
        <Image
          source={{ uri: expressionUrl }}
          style={styles.slotEmoji}
          contentFit="contain"
          cachePolicy="memory-disk"
          accessibilityLabel={slot?.type === "expression" ? slot.name : label}
        />
      ) : slot?.type === "unicode" ? (
        <Twemoji value={slot.value} size={24} />
      ) : (
        <SmileyIcon
          size={22}
          weight="fill"
          color={theme.typography.colors.muted}
        />
      )}
    </Pressable>
  );
};

interface Props {
  value: APITypingEmojis | null;
  animation: TypingEmojiAnimation | null;
  text: string | null;
  spaceId: string | null;
  onChange: (patch: Partial<TypingEmojisDraft>) => void;
}

export const ProfileTypingEmojisPage = observer(
  ({ value, animation, text, spaceId, onChange }: Props) => {
    const { t } = useTranslation("settings");
    const { t: tChat } = useTranslation("chat");
    const app = useAppStore();
    const { theme } = useTheme();
    const page = useSheetPage();
    const openEmojiPicker = useEmojiPickerPage();
    const [draft, setDraft] = useState<TypingEmojisDraft>({
      typingEmojis: value,
      typingEmojiAnimation: animation,
      typingText: text,
    });

    const contextMember = spaceId ? app.spaces.get(spaceId)?.members.me : null;
    const joinedSpaceIds = app.spaces.all.map((space) => space.id);
    const emojiFilter = (expression: Expression) =>
      canPickTypingEmoji(
        app.account?.id ?? "",
        expression,
        spaceId,
        contextMember,
        joinedSpaceIds,
      );

    const update = (patch: Partial<TypingEmojisDraft>) => {
      setDraft((current) => ({ ...current, ...patch }));
      onChange(patch);
    };

    const pickSlot = (index: number, slot: APITypingEmoji) => {
      const next: APITypingEmojis = draft.typingEmojis
        ? [...draft.typingEmojis]
        : [slot, slot, slot];
      next[index] = slot;
      update({ typingEmojis: next });
    };

    const openSlot = (index: number, label: string) =>
      openEmojiPicker(label, {
        onSelectEmoji: (emoji, skinTone) => {
          pickSlot(index, {
            type: "unicode",
            value: unifiedToEmoji(
              buildUnifiedWithSkinTone(emoji.unified, skinTone),
            ),
          });
          page.pop();
        },
        onSelectCustomEmoji: (expression) => {
          pickSlot(index, toExpressionSlot(expression));
          page.pop();
        },
        customEmojiFilter: emojiFilter,
      });

    const trio = draft.typingEmojis;
    const selectedAnimation = draft.typingEmojiAnimation ?? "bounce";

    return (
      <SheetPage>
        <View style={styles.body}>
          <Typography level="body-xs" textColor="muted">
            {t("profile.inspector.appearance.typingEmojisHint")}
          </Typography>

          <View style={styles.previewRow}>
            <View
              style={[
                styles.pill,
                {
                  backgroundColor: String(theme.colors.success),
                  gap: trio ? 4 : 5,
                },
              ]}
            >
              <TypingTrio
                emojis={trio}
                animation={selectedAnimation}
                emojiSize={18}
                dotSize={6}
                dotColor="#ffffff"
              />
            </View>
            {trio ? (
              <Button
                size="sm"
                variant="plain"
                color="neutral"
                onPress={() =>
                  update({ typingEmojis: null, typingEmojiAnimation: null })
                }
              >
                {t("profile.inspector.appearance.typingEmojisReset")}
              </Button>
            ) : null}
          </View>

          <View style={styles.slots}>
            {[0, 1, 2].map((index) => {
              const label = t("profile.inspector.appearance.typingEmojisSlot", {
                number: index + 1,
              });
              return (
                <SlotButton
                  key={index}
                  slot={trio?.[index] ?? null}
                  label={label}
                  onPress={() => openSlot(index, label)}
                />
              );
            })}
          </View>

          {trio ? (
            <View accessibilityRole="radiogroup" style={styles.animations}>
              {TYPING_EMOJI_ANIMATIONS.map((option) => {
                const selected = selectedAnimation === option;
                return (
                  <Button
                    key={option}
                    size="sm"
                    variant={selected ? "solid" : "outlined"}
                    color={selected ? "primary" : "neutral"}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => update({ typingEmojiAnimation: option })}
                  >
                    {t(
                      `profile.inspector.appearance.typingAnimations.${option}`,
                    )}
                  </Button>
                );
              })}
            </View>
          ) : null}

          <Typography level="body-sm" weight={600}>
            {t("profile.inspector.appearance.typingText")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("profile.inspector.appearance.typingTextHint")}
          </Typography>
          <Input
            value={draft.typingText ?? ""}
            maxLength={MAX_TYPING_TEXT_LENGTH}
            onChangeText={(next) =>
              update({
                typingText: next.slice(0, MAX_TYPING_TEXT_LENGTH) || null,
              })
            }
            placeholder={t(
              "profile.inspector.appearance.typingTextPlaceholder",
            )}
          />
          <Typography level="body-sm" textColor="muted">
            {draft.typingText?.trim()
              ? tChat("typing.oneCustom", {
                  name: app.account?.displayName ?? "",
                  text: draft.typingText.trim(),
                })
              : tChat("typing.one", { name: app.account?.displayName ?? "" })}
          </Typography>
        </View>
      </SheetPage>
    );
  },
);

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9999,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minHeight: 30,
  },
  slots: {
    flexDirection: "row",
    gap: 6,
  },
  slot: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  slotEmoji: {
    width: 24,
    height: 24,
  },
  animations: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
});
