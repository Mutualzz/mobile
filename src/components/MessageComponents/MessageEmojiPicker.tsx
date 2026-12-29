import type { APIComponentEmoji, APIEmojiPicker } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { useState } from "react";
import { EmojiField, emojiToValue } from "./EmojiField";

interface Props {
  picker: APIEmojiPicker;
  channel: Channel | null | undefined;
  isBusy: boolean;
  isPending: boolean;
  onPick: (value: string) => Promise<boolean>;
}

export const MessageEmojiPicker = ({
  picker,
  channel,
  isBusy,
  isPending,
  onPick,
}: Props) => {
  const [picked, setPicked] = useState(picker.emoji ?? null);

  const pick = async (emoji: APIComponentEmoji) => {
    const previous = picked;
    setPicked(emoji);
    if (!(await onPick(emojiToValue(emoji)))) setPicked(previous);
  };

  return (
    <EmojiField
      emoji={picked}
      channel={channel}
      placeholder={picker.placeholder}
      loading={isPending}
      disabled={picker.disabled || isBusy}
      onPick={(emoji) => void pick(emoji)}
    />
  );
};
