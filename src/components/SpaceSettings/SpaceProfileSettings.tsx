import { ColorInput } from "@components/ColorInput";
import { Button } from "@components/Button";
import { SpaceProfilePreview } from "@components/Space/SpaceProfilePreview";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { useAppStore } from "@hooks/useStores";
import type {
  APISpace,
  APISpaceLink,
  APISpaceTrait,
  HttpException,
} from "@mutualzz/types";
import type { ColorLike } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  appendImageDraft,
  EMPTY_IMAGE_DRAFT,
  imageDraftPreview,
  isImageDraftDirty,
  type SpaceImageDraft,
  SpaceImageField,
} from "./profile/SpaceImageField";
import { SpaceGamesField } from "./profile/SpaceGamesField";
import { SpaceLinksField } from "./profile/SpaceLinksField";
import { SpaceProfileField } from "./profile/SpaceProfileField";
import {
  duplicateTraitTexts,
  SpaceTraitsField,
} from "./profile/SpaceTraitsField";
import { COLOR_BANNER_ASPECT_RATIO } from "@components/Space/spaceBanner";

const INVITE_BACKGROUND_ASPECT_RATIO = 16 / 9;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

interface Props {
  space: Space;
}

export const SpaceProfileSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { theme } = useTheme();

  const [bannerDraft, setBannerDraft] =
    useState<SpaceImageDraft>(EMPTY_IMAGE_DRAFT);
  const [inviteBackgroundDraft, setInviteBackgroundDraft] =
    useState<SpaceImageDraft>(EMPTY_IMAGE_DRAFT);
  const [bannerColor, setBannerColor] = useState(space.bannerColor);
  const [traits, setTraits] = useState<APISpaceTrait[]>(space.traits);
  const [gameIds, setGameIds] = useState<string[]>(space.gameIds);
  const [links, setLinks] = useState<APISpaceLink[]>(space.links);
  const [showLinks, setShowLinks] = useState(space.showLinks);
  const [error, setError] = useState<string | null>(null);

  const cleanedLinks = links
    .map((link) => ({ url: link.url.trim() }))
    .filter((link) => link.url !== "");
  const cleanedTraits = traits
    .map((trait) => ({ ...trait, text: trait.text.trim() }))
    .filter((trait) => trait.text !== "");
  const hasDuplicateTraits = duplicateTraitTexts(cleanedTraits).size > 0;

  const traitsChanged =
    JSON.stringify(cleanedTraits) !== JSON.stringify(space.traits);
  const gamesChanged =
    JSON.stringify(gameIds) !== JSON.stringify(space.gameIds);
  const linksChanged =
    JSON.stringify(cleanedLinks) !== JSON.stringify(space.links);

  const hasChanges =
    isImageDraftDirty(bannerDraft) ||
    isImageDraftDirty(inviteBackgroundDraft) ||
    bannerColor !== space.bannerColor ||
    traitsChanged ||
    gamesChanged ||
    linksChanged ||
    showLinks !== space.showLinks;

  const resetFields = (source: Space | APISpace) => {
    setBannerDraft(EMPTY_IMAGE_DRAFT);
    setInviteBackgroundDraft(EMPTY_IMAGE_DRAFT);
    setBannerColor(source.bannerColor ?? null);
    setTraits(source.traits ?? []);
    setGameIds(source.gameIds ?? []);
    setLinks(source.links ?? []);
    setShowLinks(source.showLinks ?? true);
  };

  const { mutate: saveProfile, isPending: saving } = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      appendImageDraft(formData, "banner", bannerDraft);
      appendImageDraft(formData, "inviteBackground", inviteBackgroundDraft);
      if (bannerColor !== space.bannerColor)
        formData.append("bannerColor", bannerColor ?? "");
      if (traitsChanged)
        formData.append("traits", JSON.stringify(cleanedTraits));
      if (gamesChanged) formData.append("gameIds", JSON.stringify(gameIds));
      if (linksChanged) formData.append("links", JSON.stringify(cleanedLinks));
      if (showLinks !== space.showLinks)
        formData.append("showLinks", String(showLinks));

      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      resetFields(updated);
      setError(null);
      app.toasts.success(t("profile.updatedSuccess"));
    },
    onError: (err: HttpException) => {
      const message =
        err.errors?.[0]?.message ?? err.message ?? t("profile.genericError");
      setError(message);
      app.toasts.error(message);
    },
  });

  return (
    <Box gap={4} p={3}>
      <Box gap={1.5}>
        <Typography
          level="body-xs"
          weight="bold"
          textColor="muted"
          style={{ textTransform: "uppercase" }}
        >
          {t("profile.preview")}
        </Typography>
        <SpaceProfilePreview
          space={space}
          name={space.name}
          bannerUrl={imageDraftPreview(space.bannerUrl, bannerDraft)}
          bannerColor={bannerColor}
          traits={cleanedTraits}
          gameIds={gameIds}
          links={showLinks ? cleanedLinks : []}
        />
      </Box>

      {error ? (
        <Typography variant="plain" color="danger" level="body-sm">
          {error}
        </Typography>
      ) : null}

      <SpaceProfileField
        label={t("profile.banner")}
        description={t("profile.bannerHint")}
      >
        <SpaceImageField
          currentUrl={space.bannerUrl}
          draft={bannerDraft}
          onChange={setBannerDraft}
          disabled={saving}
          aspectRatio={COLOR_BANNER_ASPECT_RATIO}
          fallbackColor={bannerColor}
        />
        <Box gap={1}>
          <Typography level="body-sm" weight={600}>
            {t("profile.bannerColor")}
          </Typography>
          <ColorInput
            pickerTitle={t("profile.bannerColor")}
            value={(bannerColor ?? theme.colors.primary) as ColorLike}
            onChange={(color) => {
              const hex = String(color);
              if (HEX_COLOR.test(hex)) setBannerColor(hex.toLowerCase());
            }}
            fullWidth
            disabled={saving}
          />
          <Box flexDirection="row" alignItems="center" gap={2}>
            <Typography
              level="body-xs"
              textColor="muted"
              style={{ flex: 1, minWidth: 0 }}
            >
              {t("profile.bannerColorHint")}
            </Typography>
            {bannerColor ? (
              <Button
                size="sm"
                variant="plain"
                color="neutral"
                onPress={() => setBannerColor(null)}
                disabled={saving}
              >
                {t("profile.resetColor")}
              </Button>
            ) : null}
          </Box>
        </Box>
      </SpaceProfileField>

      <SpaceTraitsField
        space={space}
        traits={traits}
        onChange={setTraits}
        disabled={saving}
      />

      <SpaceGamesField
        gameIds={gameIds}
        onChange={setGameIds}
        disabled={saving}
      />

      <SpaceLinksField
        links={links}
        onChange={setLinks}
        showLinks={showLinks}
        onShowLinksChange={setShowLinks}
        disabled={saving}
      />

      <SpaceProfileField
        label={t("profile.inviteBackground")}
        description={t("profile.inviteBackgroundHint")}
      >
        <SpaceImageField
          currentUrl={space.inviteBackgroundUrl}
          draft={inviteBackgroundDraft}
          onChange={setInviteBackgroundDraft}
          disabled={saving}
          aspectRatio={INVITE_BACKGROUND_ASPECT_RATIO}
        />
      </SpaceProfileField>

      <SettingsDraft
        dirty={hasChanges}
        saving={saving}
        canSave={!hasDuplicateTraits}
        onSave={() => saveProfile()}
        onReset={() => {
          resetFields(space);
          setError(null);
        }}
      />
    </Box>
  );
});
