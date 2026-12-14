import {
  MESSAGE_LONG_PRESS_DELAY,
  useMessageLongPress,
} from "@contexts/MessageLongPress.context";
import { useEmojiPreview } from "@hooks/useEmojiPreview";
import type { Expression } from "@stores/objects/Expression";
import { Image } from "expo-image";
import { Pressable } from "react-native";

interface Props {
  sticker: Expression;
  size?: number;
}

export const MessageSticker = ({ sticker, size = 160 }: Props) => {
  const { openStickerPreview } = useEmojiPreview();
  const onLongPress = useMessageLongPress();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sticker.name}
      onPress={() => openStickerPreview(sticker)}
      onLongPress={onLongPress}
      delayLongPress={MESSAGE_LONG_PRESS_DELAY}
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Image
        source={{ uri: sticker.url }}
        style={{ width: size, height: size }}
        contentFit="contain"
        recyclingKey={sticker.id}
      />
    </Pressable>
  );
};
