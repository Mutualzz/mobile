import { useEmojiPreview } from "@hooks/useEmojiPreview";
import { useAppStore } from "@hooks/useStores";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import {
  findCustomEmoji,
  parseCustomEmojiShortcode,
} from "@utils/emojis/customEmoji";
import { Image as ExpoImage } from "expo-image";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { Image as RNImage, Pressable, Text, View } from "react-native";

interface Props {
  raw: string;
  isEmojiOnly?: boolean;
  inline?: boolean;
  size?: number;
}

type FetchState = "idle" | "loading" | "failed";

export const CustomEmoji = observer(
  ({ raw, isEmojiOnly = false, inline = false, size: sizeOverride }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { openCustomEmojiPreview } = useEmojiPreview();
    const [fetched, setFetched] = useState<Expression | null>(null);
    const [fetchState, setFetchState] = useState<FetchState>("idle");
    const size = sizeOverride ?? (isEmojiOnly ? 36 : 22);

    const known = findCustomEmoji(app, raw);
    const expression = known ?? fetched;
    const emojiId = parseCustomEmojiShortcode(raw)?.id;

    useEffect(() => {
      if (known || !emojiId) return;
      let isCancelled = false;
      setFetchState("loading");
      app.expressions
        .resolve(emojiId)
        .then((resolved) => {
          if (isCancelled) return;
          setFetched(resolved ?? null);
          setFetchState(resolved ? "idle" : "failed");
        })
        .catch(() => {
          if (!isCancelled) setFetchState("failed");
        });
      return () => {
        isCancelled = true;
      };
    }, [app.expressions, emojiId, known]);

    if (!raw) return null;

    if (!expression?.url) {
      if (fetchState === "loading") {
        const placeholder = (
          <View
            style={{
              width: size,
              height: size,
              borderRadius: 4,
              backgroundColor: `${theme.typography.colors.muted}22`,
            }}
          />
        );
        return inline ? <Text>{placeholder}</Text> : placeholder;
      }
      return inline ? raw : <Typography level="body-sm">{raw}</Typography>;
    }

    const handlePress = () => openCustomEmojiPreview(expression);

    if (inline) {
      return (
        <Text onPress={handlePress} accessibilityRole="button">
          <RNImage
            source={{ uri: expression.url }}
            style={{
              width: size,
              height: size,
              transform: [{ translateY: Math.round(size * 0.09) }],
            }}
            resizeMode="contain"
            accessibilityLabel={expression.name}
          />
        </Text>
      );
    }

    return (
      <Pressable onPress={handlePress} hitSlop={6}>
        <ExpoImage
          source={{ uri: expression.url }}
          style={{ width: size, height: size }}
          contentFit="contain"
          cachePolicy="memory-disk"
          accessibilityLabel={expression.name}
        />
      </Pressable>
    );
  },
);
