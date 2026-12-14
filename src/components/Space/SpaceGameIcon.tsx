import { Box, useTheme } from "@mutualzz/ui-native";
import { resolveCatalogIconUrl } from "@presence/gameIcon";
import { Image } from "expo-image";
import { GameControllerIcon } from "phosphor-react-native";
import { useState } from "react";

interface Props {
  gameId: string;
  size?: number;
}

export const SpaceGameIcon = ({ gameId, size = 32 }: Props) => {
  const { theme } = useTheme();
  const [failed, setFailed] = useState(false);

  return (
    <Box
      alignItems="center"
      justifyContent="center"
      style={{
        width: size,
        height: size,
        borderRadius: 6,
        overflow: "hidden",
        flexShrink: 0,
        backgroundColor: theme.colors.surface,
      }}
    >
      {failed ? (
        <GameControllerIcon
          size={size * 0.6}
          weight="fill"
          color={theme.typography.colors.primary}
        />
      ) : (
        <Image
          source={{ uri: resolveCatalogIconUrl(gameId, size * 2) }}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          cachePolicy="memory-disk"
          onError={() => setFailed(true)}
        />
      )}
    </Box>
  );
};
