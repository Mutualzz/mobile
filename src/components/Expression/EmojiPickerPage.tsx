import { EmojiPickerContent } from "@components/Expression/EmojiPickerContent";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import type { Expression } from "@stores/objects/Expression";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { useCallback } from "react";

export interface EmojiPickerHandlers {
  onSelectEmoji: (emoji: PickerEmoji, skinTone: SkinTone) => void;
  onSelectCustomEmoji: (expression: Expression) => void;
}

const EmojiPickerPage = ({
  onSelectEmoji,
  onSelectCustomEmoji,
}: EmojiPickerHandlers) => (
  <SheetPage scrollable={false}>
    <EmojiPickerContent
      onSelectEmoji={onSelectEmoji}
      onSelectCustomEmoji={onSelectCustomEmoji}
    />
  </SheetPage>
);

export function useEmojiPickerPage() {
  const { push } = useSheetPage();

  return useCallback(
    (title: string, handlers: EmojiPickerHandlers) => {
      push(<EmojiPickerPage {...handlers} />, {
        key: "emoji-picker",
        title,
        size: "tall",
      });
    },
    [push],
  );
}
