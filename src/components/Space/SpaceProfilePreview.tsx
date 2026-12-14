import { Paper } from "@components/Paper";
import type {
  APISpaceLink,
  APISpacePartial,
  APISpaceTrait,
} from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { findOfficialGameById } from "@presence/remoteGameCatalog";
import type { Space } from "@stores/objects/Space";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { SpaceGameIcon } from "./SpaceGameIcon";
import { SpaceIcon } from "./SpaceIcon";
import { SpaceLinkButtons } from "./SpaceLinkButtons";
import { SpaceTraitPill } from "./SpaceTraitPill";
import { useBannerAspectRatio } from "./useBannerAspectRatio";

const VISIBLE_GAME_LIMIT = 6;
const ICON_SIZE = 64;
const ICON_FRAME = 8;
const GAME_ICON_SIZE = 32;

interface Props {
  space: Space | APISpacePartial;
  name: string;
  bannerUrl: string | null;
  bannerColor: string | null;
  traits: APISpaceTrait[];
  gameIds: string[];
  links: APISpaceLink[];
}

export const SpaceProfilePreview = observer(
  ({ space, name, bannerUrl, bannerColor, traits, gameIds, links }: Props) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const { aspectRatio, onBannerLoad } = useBannerAspectRatio(bannerUrl);
    const visibleGameIds = gameIds.slice(0, VISIBLE_GAME_LIMIT);
    const hiddenGameCount = gameIds.length - visibleGameIds.length;

    return (
      <Paper
        variant="outlined"
        style={{
          borderRadius: 12,
          overflow: "hidden",
          backgroundColor: theme.colors.surface,
        }}
      >
        <Box
          style={{
            width: "100%",
            aspectRatio,
            backgroundColor: bannerColor ?? theme.colors.primary,
          }}
        >
          {bannerUrl ? (
            <Image
              source={{ uri: bannerUrl }}
              style={{ width: "100%", height: "100%" }}
              contentFit="cover"
              cachePolicy="memory-disk"
              onLoad={onBannerLoad}
            />
          ) : null}
        </Box>
        <Box gap={1.5} px={3} pb={3}>
          <Box
            alignItems="center"
            justifyContent="center"
            style={{
              marginTop: -(ICON_SIZE + ICON_FRAME) / 2,
              width: ICON_SIZE + ICON_FRAME,
              height: ICON_SIZE + ICON_FRAME,
              borderRadius: 16,
              backgroundColor: theme.colors.surface,
            }}
          >
            <SpaceIcon space={space} size={ICON_SIZE} />
          </Box>
          <Typography level="title-md" weight="bold">
            {name || space.name}
          </Typography>
          {traits.length > 0 ? (
            <Box flexDirection="row" flexWrap="wrap" gap={0.75}>
              {traits.map((trait) => (
                <SpaceTraitPill key={trait.text} trait={trait} />
              ))}
            </Box>
          ) : null}
          {gameIds.length > 0 ? (
            <Box gap={0.75}>
              <Typography
                level="body-xs"
                weight="bold"
                textColor="muted"
                style={{ textTransform: "uppercase" }}
              >
                {t("profile.games")}
              </Typography>
              <Box flexDirection="row" alignItems="center" gap={0.75}>
                {visibleGameIds.map((gameId) => (
                  <Box
                    key={gameId}
                    accessible
                    accessibilityLabel={
                      findOfficialGameById(gameId)?.name ?? gameId
                    }
                  >
                    <SpaceGameIcon gameId={gameId} size={GAME_ICON_SIZE} />
                  </Box>
                ))}
                {hiddenGameCount > 0 ? (
                  <Typography level="body-sm" textColor="muted">
                    +{hiddenGameCount}
                  </Typography>
                ) : null}
              </Box>
            </Box>
          ) : null}
          <SpaceLinkButtons links={links} />
        </Box>
      </Paper>
    );
  },
);
