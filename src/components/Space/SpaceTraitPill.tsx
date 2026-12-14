import { Twemoji } from "@components/emojis/Twemoji";
import type { APISpaceTrait } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { typingExpressionUrl } from "@utils/typingEmojis";
import { Image } from "expo-image";
import type { ReactNode } from "react";

const EMOJI_SIZE = 16;

interface Props {
  trait: APISpaceTrait;
  endDecorator?: ReactNode;
}

export const SpaceTraitPill = ({ trait, endDecorator }: Props) => {
  const { theme } = useTheme();
  const expressionUrl = trait.emoji ? typingExpressionUrl(trait.emoji) : null;

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={1}
      py={0.75}
      pl={2}
      pr={endDecorator ? 0.75 : 2}
      style={{
        borderRadius: 9999,
        backgroundColor: formatColor(theme.colors.neutral, {
          alpha: 10,
          format: "hexa",
        }),
      }}
    >
      {expressionUrl ? (
        <Image
          source={{ uri: expressionUrl }}
          style={{ width: EMOJI_SIZE, height: EMOJI_SIZE }}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
      ) : trait.emoji?.type === "unicode" ? (
        <Twemoji value={trait.emoji.value} size={EMOJI_SIZE} />
      ) : null}
      <Typography level="body-sm" weight={500}>
        {trait.text}
      </Typography>
      {endDecorator}
    </Box>
  );
};
