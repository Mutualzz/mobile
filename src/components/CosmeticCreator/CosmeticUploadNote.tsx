import {
  COSMETIC_DECORATION_AVATAR_AREA,
  COSMETIC_FRAME_IMAGE_OUTSET,
  COSMETIC_FRAME_IMAGE_SLICE,
  COSMETIC_IMAGE_SIZES,
  type CosmeticKind,
  MAX_COSMETIC_IMAGE_BYTES,
  MIN_DECORATION_ART_AVATAR_SIZE,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";

export const CosmeticUploadNote = ({ kind }: { kind: CosmeticKind }) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const imageSize = COSMETIC_IMAGE_SIZES[kind];
  const lines = [
    t("cosmeticCreator.upload.formatsMobile", {
      megabytes: MAX_COSMETIC_IMAGE_BYTES / 1024 / 1024,
    }),
    kind === "profileEffect"
      ? t("cosmeticCreator.upload.sizeProfileEffect", {
          width: imageSize.width,
          maxHeight: imageSize.maxHeight ?? imageSize.height,
          minimum: imageSize.width / 2,
        })
      : t(
          kind === "nameplate"
            ? "cosmeticCreator.upload.sizeNameplate"
            : kind === "profileFrame"
              ? "cosmeticCreator.upload.sizeProfileFrame"
              : "cosmeticCreator.upload.size",
          {
            size: `${imageSize.width}×${imageSize.height}`,
            minimum: imageSize.width / 2,
          },
        ),
    ...(kind === "decoration"
      ? [
          t("cosmeticCreator.upload.decorationLayout", {
            avatar: COSMETIC_DECORATION_AVATAR_AREA,
          }),
          t("cosmeticCreator.upload.decorationSmallAvatars", {
            minimum: MIN_DECORATION_ART_AVATAR_SIZE,
          }),
        ]
      : []),
    ...(kind === "nameplate"
      ? [
          t("cosmeticCreator.upload.nameplateLayout"),
          t("cosmeticCreator.upload.nameplateAnimation"),
        ]
      : []),
    ...(kind === "profileEffect"
      ? [
          t("cosmeticCreator.upload.profileEffectLayout"),
          t("cosmeticCreator.upload.profileEffectAnimation"),
        ]
      : []),
    ...(kind === "profileFrame"
      ? [
          t("cosmeticCreator.upload.profileFrameLayout", {
            slice: COSMETIC_FRAME_IMAGE_SLICE,
            outset: COSMETIC_FRAME_IMAGE_OUTSET,
          }),
          t("cosmeticCreator.upload.profileFrameAnimation"),
        ]
      : []),
  ];

  return (
    <Stack
      direction="column"
      spacing={0.75}
      p={1.25}
      style={{
        borderWidth: 1,
        borderRadius: 8,
        borderColor: formatColor(theme.typography.colors.primary, {
          alpha: 16,
          format: "hexa",
        }),
      }}
    >
      <Typography level="label-xs">
        {t("cosmeticCreator.upload.title")}
      </Typography>
      {lines.map((line) => (
        <Typography key={line} level="body-xs" textColor="muted">
          {line}
        </Typography>
      ))}
    </Stack>
  );
};
