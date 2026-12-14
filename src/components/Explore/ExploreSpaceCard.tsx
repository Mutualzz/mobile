import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceGameIcon } from "@components/Space/SpaceGameIcon";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceTraitPill } from "@components/Space/SpaceTraitPill";
import { COLOR_BANNER_ASPECT_RATIO } from "@components/Space/spaceBanner";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import type {
  APIDiscoverableSpace,
  APISpaceMember,
  APISpaceTrait,
} from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { findOfficialGameById } from "@presence/remoteGameCatalog";
import { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

const ICON_SIZE = 56;
const ICON_FRAME = 8;
const GAME_ICON_SIZE = 28;
const DOT_SIZE = 8;
const VISIBLE_TRAIT_LIMIT = 4;
const VISIBLE_GAME_LIMIT = 5;

interface Props {
  space: APIDiscoverableSpace;
  onSelectTrait: (trait: APISpaceTrait) => void;
  onSelectGame: (gameId: string) => void;
}

const CountDot = ({ color }: { color: string }) => (
  <View
    style={{
      width: DOT_SIZE,
      height: DOT_SIZE,
      borderRadius: 9999,
      backgroundColor: color,
    }}
  />
);

export const ExploreSpaceCard = observer(
  ({ space, onSelectTrait, onSelectGame }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("space");
    const { navigate } = useAppNavigation();
    const isMember = !!app.spaces.get(space.id);
    const bannerUrl = Space.constructBannerUrl(space.id, space.banner, 512);
    const traits = (space.traits ?? []).slice(0, VISIBLE_TRAIT_LIMIT);
    const gameIds = space.gameIds ?? [];
    const visibleGameIds = gameIds.slice(0, VISIBLE_GAME_LIMIT);
    const hiddenGameCount = gameIds.length - visibleGameIds.length;

    const goToSpace = () => {
      app.setSpacesDrawerOpen(true);
      navigate(`/spaces/${space.id}`, { replace: true });
    };

    const { mutate: join, isPending: isJoining } = useMutation({
      mutationKey: ["explore-join", space.id],
      mutationFn: () =>
        app.rest.put<APISpaceMember>(`/spaces/${space.id}/members`, {
          discovery: true,
        }),
      onSuccess: goToSpace,
      onError: (exception: Error) => app.toasts.error(exception.message),
    });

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
            aspectRatio: COLOR_BANNER_ASPECT_RATIO,
            backgroundColor: space.bannerColor ?? theme.colors.primary,
          }}
        >
          {bannerUrl ? (
            <Image
              source={{ uri: bannerUrl }}
              style={{ width: "100%", height: "100%" }}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : null}
        </Box>
        <Box gap={1.5} px={2.5} pb={2.5}>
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

          <Box gap={0.5}>
            <Box flexDirection="row" alignItems="center" gap={0.75}>
              <Typography
                level="title-sm"
                weight="bold"
                truncate="single"
                style={{ flexShrink: 1 }}
              >
                {space.name}
              </Typography>
              <SpaceBadge flags={space.flags} />
              {space.nsfw ? (
                <Typography level="body-xs" weight="bold" color="danger">
                  {t("explore.nsfw")}
                </Typography>
              ) : null}
            </Box>
            {space.description ? (
              <Typography level="body-sm" textColor="muted" numberOfLines={3}>
                {space.description}
              </Typography>
            ) : null}
          </Box>

          {traits.length > 0 ? (
            <Box flexDirection="row" flexWrap="wrap" gap={0.75}>
              {traits.map((trait) => (
                <Pressable
                  key={trait.text}
                  accessibilityRole="button"
                  onPress={() => onSelectTrait(trait)}
                >
                  <SpaceTraitPill trait={trait} />
                </Pressable>
              ))}
            </Box>
          ) : null}

          {visibleGameIds.length > 0 ? (
            <Box flexDirection="row" alignItems="center" gap={0.75}>
              {visibleGameIds.map((gameId) => (
                <Pressable
                  key={gameId}
                  accessibilityRole="button"
                  accessibilityLabel={
                    findOfficialGameById(gameId)?.name ?? gameId
                  }
                  onPress={() => onSelectGame(gameId)}
                >
                  <SpaceGameIcon gameId={gameId} size={GAME_ICON_SIZE} />
                </Pressable>
              ))}
              {hiddenGameCount > 0 ? (
                <Typography level="body-sm" textColor="muted">
                  +{hiddenGameCount}
                </Typography>
              ) : null}
            </Box>
          ) : null}

          <Box
            flexDirection="row"
            alignItems="center"
            justifyContent="space-between"
            gap={1.5}
            pt={0.5}
          >
            <Box flexDirection="row" alignItems="center" gap={1.5}>
              <Box flexDirection="row" alignItems="center" gap={0.75}>
                <CountDot color={theme.colors.success} />
                <Typography level="body-xs" textColor="muted">
                  {t("explore.onlineCount", { count: space.onlineCount })}
                </Typography>
              </Box>
              <Box flexDirection="row" alignItems="center" gap={0.75}>
                <CountDot color={theme.colors.neutral} />
                <Typography level="body-xs" textColor="muted">
                  {t("roles.memberCount", { count: space.memberCount })}
                </Typography>
              </Box>
            </Box>
            <Button
              size="sm"
              variant={isMember ? "soft" : "solid"}
              color={isMember ? "neutral" : "success"}
              disabled={isJoining}
              onPress={isMember ? goToSpace : () => join()}
            >
              {isMember ? t("explore.goToSpace") : t("explore.join")}
            </Button>
          </Box>
        </Box>
      </Paper>
    );
  },
);
