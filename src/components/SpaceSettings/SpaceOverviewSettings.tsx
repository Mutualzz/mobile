import { NsfwFlagToggle } from "@components/Space/NsfwFlagToggle";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { SpaceLanguageField } from "./profile/SpaceLanguageField";
import { useAppStore } from "@hooks/useStores";
import type { APISpace, HttpException } from "@mutualzz/types";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import type { Selection } from "@utils/markdown/types";
import {
  useScaledDescriptionMinHeight,
  useScaledSquareSize,
} from "@utils/accessibilityLayout";
import { CameraIcon, TrashIcon } from "phosphor-react-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { Image, Pressable } from "react-native";
import ImagePicker from "react-native-image-crop-picker";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
}

function extensionForMime(mime: string) {
  if (mime.includes("png")) return "png";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

export const SpaceOverviewSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { t: tSettings } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { theme } = useTheme();
  const spaceIconSize = useScaledSquareSize(80);
  const descriptionMinHeight = useScaledDescriptionMinHeight(100);

  const [name, setName] = useState(space.name);
  const [description, setDescription] = useState(space.description ?? "");
  const [locale, setLocale] = useState(space.locale);
  const [descriptionSelection, setDescriptionSelection] = useState<Selection>({
    start: 0,
    end: 0,
  });
  const [imageFile, setImageFile] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState("image/jpeg");
  const [removeIcon, setRemoveIcon] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasChanges =
    name.trim() !== space.name ||
    (description ?? "") !== (space.description ?? "") ||
    imageFile !== null ||
    removeIcon ||
    locale !== space.locale;

  const { mutate: saveProfile, isPending: saving } = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("description", description);

      if (removeIcon) {
        formData.append("icon", "");
      } else if (imageFile) {
        formData.append("icon", {
          uri: imageFile,
          type: imageMime,
          name: `space-icon.${extensionForMime(imageMime)}`,
        } as unknown as Blob);
      }

      if (locale !== space.locale) formData.append("locale", locale ?? "");

      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      setLocale(updated.locale ?? null);
      setImageFile(null);
      setImageMime("image/jpeg");
      setRemoveIcon(false);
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

  const handlePickIcon = () => {
    ImagePicker.openPicker({
      mediaType: "photo",
      cropping: true,
      cropperCircleOverlay: true,
    })
      .then((image) => {
        setImageFile(image.path);
        setImageMime(image.mime ?? "image/jpeg");
        setRemoveIcon(false);
        setError(null);
      })
      .catch(() => {
        return;
      });
  };

  const clearImage = () => {
    setImageFile(null);
    setImageMime("image/jpeg");
  };

  return (
    <Box gap={4} p={3}>
      <Box style={{ gap: 8 }}>
        <Typography level="body-sm" weight={600}>
          {t("profile.spaceIcon")}
        </Typography>
        <Box
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 16,
          }}
        >
          {imageFile ? (
            <Box style={{ gap: 8, alignItems: "center" }}>
              <Image
                source={{ uri: imageFile }}
                style={{
                  width: spaceIconSize,
                  height: spaceIconSize,
                  borderRadius: spaceIconSize / 2,
                }}
              />
              <Button
                style={{ alignSelf: "center" }}
                size="sm"
                variant="plain"
                color="danger"
                onPress={clearImage}
              >
                {tCommon("cancel")}
              </Button>
            </Box>
          ) : (
            <Pressable onPress={handlePickIcon} disabled={saving}>
              <Box
                style={{
                  position: "relative",
                  width: spaceIconSize,
                  height: spaceIconSize,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <SpaceIcon
                  space={removeIcon ? null : space}
                  size={spaceIconSize}
                />
                <Box
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    borderRadius: spaceIconSize / 2,
                    backgroundColor: "rgba(0,0,0,0.45)",
                  }}
                >
                  <CameraIcon
                    size={18}
                    color={theme.typography.colors.primary}
                    weight="fill"
                  />
                  <Typography
                    level="body-xs"
                    weight={700}
                    style={{ textAlign: "center" }}
                  >
                    {tSettings("account.change")}
                  </Typography>
                </Box>
              </Box>
            </Pressable>
          )}

          {!imageFile && space.icon && !removeIcon && (
            <Button
              size="sm"
              variant="soft"
              color="danger"
              startDecorator={<TrashIcon size={16} weight="fill" />}
              onPress={() => setRemoveIcon(true)}
              disabled={saving}
            >
              {t("channels.removeIcon")}
            </Button>
          )}

          {removeIcon && (
            <Button
              size="sm"
              variant="plain"
              onPress={() => setRemoveIcon(false)}
              disabled={saving}
            >
              {t("channels.restoreIcon")}
            </Button>
          )}
        </Box>
      </Box>

      <Box style={{ gap: 8 }}>
        <Typography level="body-sm" weight={600}>
          {t("profile.name")}{" "}
          <Typography variant="plain" color="danger">
            *
          </Typography>
        </Typography>
        <InputDefault
          fullWidth
          value={name}
          onChangeText={(value) => {
            setError(null);
            setName(value);
          }}
          editable={!saving}
        />
      </Box>

      <Box style={{ gap: 8 }}>
        <Typography level="body-sm" weight={600}>
          {t("profile.description")}
        </Typography>
        <Paper
          style={{
            padding: 8,
            borderRadius: 12,
            minHeight: descriptionMinHeight,
          }}
          elevation={app.settings?.preferEmbossed ? 2 : 0}
        >
          <MarkdownInput
            paddingLeft={14}
            paddingRight={14}
            paddingTop={12}
            paddingBottom={12}
            value={description}
            onChange={setDescription}
            selection={descriptionSelection}
            onChangeSelection={setDescriptionSelection}
            placeholder={t("profile.descriptionPlaceholder")}
            editable={!saving}
            enableMentions={false}
            enableEmoticons={false}
            enableEmojiAutocomplete={false}
            elevation={0}
          />
        </Paper>
      </Box>

      <SettingsCard>
        <SpaceLanguageField
          locale={locale}
          onChange={setLocale}
          disabled={saving}
        />
      </SettingsCard>

      <NsfwFlagToggle kind="space" space={space} />

      {error && (
        <Typography variant="plain" color="danger" level="body-sm">
          {error}
        </Typography>
      )}

      <SettingsDraft
        dirty={hasChanges}
        saving={saving}
        canSave={name.trim().length > 0}
        onSave={() => saveProfile()}
        onReset={() => {
          setName(space.name);
          setDescription(space.description ?? "");
          setLocale(space.locale);
          clearImage();
          setRemoveIcon(false);
          setError(null);
        }}
      />
    </Box>
  );
});
