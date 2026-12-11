import { Paper } from "@components/Paper";
import { AvatarStudioMethodCards } from "@components/Avatar/AvatarStudioMethodCards";
import { Button } from "@components/Button";
import { CosmeticsField } from "@components/CosmeticCreator/CosmeticsField";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  SettingsCard,
  SettingsScroll,
  SettingsStackSection,
} from "@components/UserSettings/SettingsField";
import { useSettingsIconColor } from "@components/UserSettings/settingsTheme";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import type { APIPrivateUser } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useScaledSettingsProfileCardMetrics } from "@utils/accessibilityLayout";
import { getErrorMessage } from "@utils/errors";
import type { ColorLike } from "@mutualzz/ui-core";
import { observer } from "mobx-react-lite";
import { PaletteIcon } from "phosphor-react-native";
import { useState } from "react";
import ImagePicker from "react-native-image-crop-picker";
import { useTranslation } from "react-i18next";

export const UserProfileSettings = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tSpace } = useTranslation("space");
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const primaryIconColor = useSettingsIconColor("primary");
  const account = app.account;
  const embossed = app.settings?.preferEmbossed;
  const cardMetrics = useScaledSettingsProfileCardMetrics();

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!account) return null;

  const uploadAvatar = () => {
    if (uploadingAvatar) return;

    ImagePicker.openPicker({
      mediaType: "photo",
      cropping: true,
      cropperCircleOverlay: true,
    })
      .then(async (image) => {
        setUploadingAvatar(true);
        setError(null);

        try {
          const formData = new FormData();
          formData.append("avatar", {
            uri: image.path,
            type: image.mime ?? "image/jpeg",
            name: image.filename ?? "avatar.jpg",
          } as unknown as Blob);

          if (image.cropRect) {
            formData.append("crop", JSON.stringify(image.cropRect));
          }

          const updated = await app.rest.patchFormData<APIPrivateUser>(
            "@me",
            formData,
          );

          if (updated) {
            app.setUser(updated);
            app.users.update(updated);
          }
        } catch (uploadError) {
          setError(
            getErrorMessage(uploadError, t("profile.failedUploadAvatar")),
          );
        } finally {
          setUploadingAvatar(false);
          void ImagePicker.clean();
        }
      })
      .catch(() => {
        return;
      })
      .finally(() => {
        void ImagePicker.clean();
      });
  };

  const removeAvatar = async () => {
    if (removingAvatar || !account.avatar) return;

    setRemovingAvatar(true);
    setError(null);

    try {
      const updated = await app.rest.patch<APIPrivateUser>("@me", {
        avatar: null,
      });
      if (updated) {
        app.setUser(updated);
        app.users.update(updated);
      }
    } catch (removeError) {
      setError(getErrorMessage(removeError, t("profile.failedRemoveAvatar")));
    } finally {
      setRemovingAvatar(false);
    }
  };

  return (
    <SettingsScroll>
      <SettingsStackSection title={t("nav.avatar")} first>
        <SettingsCard
          gap={0}
          style={{
            paddingVertical: 0,
            paddingHorizontal: 0,
            overflow: "hidden",
          }}
        >
          <Paper
            variant="solid"
            color={account.accentColor as ColorLike}
            style={{
              height: cardMetrics.bannerHeight,
              width: "100%",
              borderRadius: 0,
            }}
          />
          <Box
            style={{
              flexDirection: "row",
              alignItems: "flex-end",
              gap: 6,
              paddingHorizontal: 8,
              paddingBottom: 8,
              marginTop: -cardMetrics.avatarOverlap,
            }}
          >
            <UserAvatar user={account} size={cardMetrics.avatarSize} badge />
            <Box style={{ flex: 1, minWidth: 0, paddingBottom: 2, gap: 1 }}>
              <Typography level="title-md" weight={600}>
                {account.displayName}
              </Typography>
              <Typography level="body-sm" style={{ opacity: 0.75 }}>
                @{account.username}
              </Typography>
            </Box>
          </Box>
        </SettingsCard>

        <SettingsCard
          title={t("profile.avatarStudio")}
          description={t("profile.avatarStudioDescriptionDesktop")}
        >
          <Button
            color="primary"
            onPress={() => navigate("/settings/avatar-editor")}
          >
            {t("profile.openAvatarStudio")}
          </Button>
        </SettingsCard>

        <AvatarStudioMethodCards
          embossed={embossed}
          onUpload={uploadAvatar}
          onDraw={() =>
            navigate({
              pathname: "/settings/avatar-editor",
              params: { method: "draw" },
            })
          }
          onAvatars={() =>
            navigate({
              pathname: "/settings/avatar-editor",
              params: { method: "avatars" },
            })
          }
        />

        <Button
          disabled={removingAvatar || !account.avatar}
          color="danger"
          size="sm"
          onPress={() => removeAvatar()}
          style={{ alignSelf: "flex-start" }}
        >
          {t("profile.removeCurrentAvatar")}
        </Button>

        {error ? (
          <Typography level="body-sm" color="danger" variant="plain">
            {error}
          </Typography>
        ) : null}
      </SettingsStackSection>

      <SettingsStackSection title={t("profile.profilePage")}>
        <SettingsCard description={t("profile.profilePageDescription")}>
          <Button
            color="primary"
            startDecorator={
              <PaletteIcon weight="fill" size={18} color={primaryIconColor} />
            }
            onPress={() => navigate("/settings/profile-editor")}
          >
            {t("profile.customizeProfile")}
          </Button>
        </SettingsCard>
      </SettingsStackSection>

      <SettingsStackSection
        title={t("profile.inspector.appearance.cosmetics")}
        description={t("profile.inspector.appearance.cosmeticsHint")}
      >
        <SettingsCard>
          <CosmeticsField spaceId={null} />
        </SettingsCard>
      </SettingsStackSection>

      <SettingsStackSection
        title={tSpace("spaceProfile.settingsTitle")}
        description={tSpace("spaceProfile.description")}
      >
        <SettingsCard gap={12}>
          {app.spaces.positioned.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {tSpace("spaceProfile.noSpaces")}
            </Typography>
          ) : (
            app.spaces.positioned.map((space) => (
              <Box
                key={space.id}
                style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
              >
                <SpaceIcon space={space} size={32} />
                <Typography
                  level="body-sm"
                  weight={500}
                  numberOfLines={1}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  {space.name}
                </Typography>
                <Button
                  size="sm"
                  color="neutral"
                  onPress={() =>
                    navigate({
                      pathname: "/settings/profile-editor",
                      params: { spaceId: space.id },
                    })
                  }
                >
                  {tSpace("spaceProfile.openInEditor")}
                </Button>
              </Box>
            ))
          )}
        </SettingsCard>
      </SettingsStackSection>
    </SettingsScroll>
  );
});
