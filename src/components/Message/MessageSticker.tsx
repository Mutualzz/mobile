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

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sticker.name}
      onPress={() => openStickerPreview(sticker)}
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
