import { Button } from "@components/Button";
import { Box, useTheme } from "@mutualzz/ui-native";
import { Image } from "expo-image";
import { ImageIcon, TrashIcon, UploadSimpleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import type { DimensionValue } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

export interface SpaceImageDraft {
  uri: string | null;
  mime: string | null;
  remove: boolean;
}

export const EMPTY_IMAGE_DRAFT: SpaceImageDraft = {
  uri: null,
  mime: null,
  remove: false,
};

export const isImageDraftDirty = (draft: SpaceImageDraft) =>
  draft.remove || draft.uri !== null;

export const imageDraftPreview = (
  currentUrl: string | null,
  draft: SpaceImageDraft,
) => {
  if (draft.remove) return null;
  return draft.uri ?? currentUrl;
};

const extensionForMime = (mime: string) => {
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  return "jpg";
};

export const appendImageDraft = (
  formData: FormData,
  field: "banner" | "inviteBackground",
  draft: SpaceImageDraft,
) => {
  if (draft.remove) {
    formData.append(field, "");
    return;
  }
  if (!draft.uri) return;
  const mime = draft.mime ?? "image/jpeg";
  formData.append(field, {
    uri: draft.uri,
    type: mime,
    name: `${field}.${extensionForMime(mime)}`,
  } as unknown as Blob);
};

interface Props {
  currentUrl: string | null;
  draft: SpaceImageDraft;
  onChange: (draft: SpaceImageDraft) => void;
  disabled?: boolean;
  aspectRatio: number;
  width?: DimensionValue;
  fallbackColor?: string | null;
}

export const SpaceImageField = ({
  currentUrl,
  draft,
  onChange,
  disabled,
  aspectRatio,
  width = "100%",
  fallbackColor,
}: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const previewUrl = imageDraftPreview(currentUrl, draft);

  const pickImage = () => {
    ImagePicker.openPicker({ mediaType: "photo", cropping: false })
      .then((image) =>
        onChange({
          uri: image.path,
          mime: image.mime ?? "image/jpeg",
          remove: false,
        }),
      )
      .catch(() => {
        return;
      });
  };

  return (
    <Box gap={2}>
      <Box
        alignItems="center"
        justifyContent="center"
        style={{
          width,
          aspectRatio,
          borderRadius: 12,
          overflow: "hidden",
          backgroundColor: fallbackColor ?? theme.colors.surface,
        }}
      >
        {previewUrl ? (
          <Image
            source={{ uri: previewUrl }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : (
          <ImageIcon
            size={28}
            weight="fill"
            color={theme.typography.colors.muted}
          />
        )}
      </Box>
      <Box flexDirection="row" flexWrap="wrap" gap={2}>
        <Button
          size="sm"
          variant="soft"
          startDecorator={<UploadSimpleIcon size={16} weight="bold" />}
          onPress={pickImage}
          disabled={disabled}
        >
          {previewUrl ? t("profile.changeImage") : t("profile.uploadImage")}
        </Button>
        {draft.uri ? (
          <Button
            size="sm"
            variant="plain"
            color="neutral"
            onPress={() => onChange(EMPTY_IMAGE_DRAFT)}
            disabled={disabled}
          >
            {t("profile.cancelImage")}
          </Button>
        ) : null}
        {!draft.uri && currentUrl && !draft.remove ? (
          <Button
            size="sm"
            variant="soft"
            color="danger"
            startDecorator={<TrashIcon size={16} weight="fill" />}
            onPress={() => onChange({ ...EMPTY_IMAGE_DRAFT, remove: true })}
            disabled={disabled}
          >
            {t("profile.removeImage")}
          </Button>
        ) : null}
        {draft.remove ? (
          <Button
            size="sm"
            variant="plain"
            onPress={() => onChange(EMPTY_IMAGE_DRAFT)}
            disabled={disabled}
          >
            {t("profile.restoreImage")}
          </Button>
        ) : null}
      </Box>
    </Box>
  );
};
