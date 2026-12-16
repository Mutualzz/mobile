import { Button } from "@components/Button";
import { ChipGroup } from "@components/Profile/widgets/editor/widgetEditFields";
import { useAppStore } from "@hooks/useStores";
import {
  PROFILE_BACKGROUND_IMAGE_FITS,
  type ProfileBackgroundImageFit,
} from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { pickProfileImageForUpload } from "@utils/profileImagePicker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import ImagePicker from "react-native-image-crop-picker";

interface BackgroundImagePatch {
  backgroundImage?: string | null;
  backgroundImageFit?: ProfileBackgroundImageFit | null;
}

interface Props {
  backgroundImage: string | null;
  backgroundImageFit: ProfileBackgroundImageFit | null;
  onChange: (patch: BackgroundImagePatch) => void;
  disabled?: boolean;
}

export const ProfileBackgroundImageFields = ({
  backgroundImage,
  backgroundImageFit,
  onChange,
  disabled,
}: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fit = backgroundImageFit ?? "fill";

  const uploadBackground = async () => {
    if (uploading) return;

    try {
      const image = await pickProfileImageForUpload();
      if (!image) return;

      setUploading(true);
      setError(null);
      try {
        const result = await app.profiles.uploadAsset("background", {
          uri: image.path,
          type: image.mime,
          name: image.name,
        });
        onChange({ backgroundImage: result.hash });
      } catch (uploadError) {
        setError(
          uploadError instanceof Error
            ? uploadError.message
            : t("profile.inspector.failedUploadAsset", {
                label: t("profile.inspector.assetLabels.background"),
              }),
        );
      } finally {
        setUploading(false);
        void ImagePicker.clean();
      }
    } catch (pickError) {
      setError(
        pickError instanceof Error
          ? pickError.message
          : t("profile.inspector.failedPickImage"),
      );
    }
  };

  return (
    <Box gap={2}>
      <Typography level="body-sm" weight="bold">
        {t("profile.inspector.backgroundImage")}
      </Typography>
      <Box flexDirection="row" gap={2}>
        <Button
          size="sm"
          color="neutral"
          disabled={disabled || uploading}
          onPress={() => void uploadBackground()}
        >
          {uploading
            ? t("expressions.uploading")
            : t("profile.inspector.uploadImage")}
        </Button>
        {backgroundImage ? (
          <Button
            size="sm"
            color="neutral"
            variant="plain"
            disabled={disabled || uploading}
            onPress={() => onChange({ backgroundImage: null })}
          >
            {t("profile.remove")}
          </Button>
        ) : null}
      </Box>
      {error ? (
        <Typography level="body-xs" color="danger">
          {error}
        </Typography>
      ) : null}
      {backgroundImage ? (
        <Box gap={1.5}>
          <Typography level="body-xs" weight="bold" textColor="muted">
            {t("profile.inspector.backgroundImageFit.title")}
          </Typography>
          <ChipGroup
            options={PROFILE_BACKGROUND_IMAGE_FITS.map((option) => ({
              value: option,
              label: t(`profile.inspector.backgroundImageFit.${option}`),
            }))}
            value={fit}
            onChange={(next) =>
              onChange({ backgroundImageFit: next === "fill" ? null : next })
            }
          />
          <Typography level="body-xs" textColor="muted">
            {t(`profile.inspector.backgroundImageFit.${fit}Hint`)}
          </Typography>
        </Box>
      ) : null}
    </Box>
  );
};
