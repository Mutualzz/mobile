import { useEmojiPickerPage } from "@components/Expression/EmojiPickerPage";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { pickerEmojiToReactionEmoji } from "@mutualzz/client";
import type { APIComponentEmoji } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { canUseCustomEmoji } from "@utils/expressions";
import { observer } from "mobx-react-lite";
import { SmileyIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { ComponentEmoji } from "./ComponentEmoji";
import { PickerField } from "./PickerField";

interface Props {
  emoji: APIComponentEmoji | null;
  channel: Channel | null | undefined;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  loading?: boolean;
  onPick: (emoji: APIComponentEmoji) => void;
}

export const emojiToValue = (emoji: APIComponentEmoji) =>
  emoji.id ?? emoji.name;

export const EmojiField = observer(
  ({
    emoji,
    channel,
    placeholder,
    label,
    disabled,
    loading,
    onPick,
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const { pop } = useSheet();
    const openEmojiPicker = useEmojiPickerPage();
    const text = placeholder ?? t("components.pickEmoji");

    const pick = (picked: APIComponentEmoji) => {
      pop();
      onPick(picked);
    };

    const openPicker = () =>
      openEmojiPicker(label ?? text, {
        onSelectEmoji: (picked, skinTone) => {
          const reaction = pickerEmojiToReactionEmoji(picked, skinTone);
          if (reaction.type === "unicode") pick({ name: reaction.value });
        },
        onSelectCustomEmoji: ({ id, name }) => pick({ id, name }),
        customEmojiFilter: (expression) =>
          !!app.account &&
          canUseCustomEmoji(
            app.account.id,
            expression,
            channel?.space?.members.me,
            channel,
          ),
      });

    return (
      <PickerField
        text={text}
        label={label ?? text}
        icon={
          emoji ? (
            <ComponentEmoji emoji={emoji} />
          ) : (
            <SmileyIcon size={18} color={theme.typography.colors.muted} />
          )
        }
        isFilled={!!emoji}
        isLoading={loading}
        disabled={disabled}
        onPress={openPicker}
      />
    );
  },
);
