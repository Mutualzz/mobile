import { AvatarDefaultsPanel } from "@components/Avatar/AvatarDefaultsPanel";
import { AvatarDrawDraftsSection } from "@components/Avatar/AvatarDrawDraftsSection";
import { AvatarDrawEditor } from "@components/Avatar/AvatarDrawEditor";
import { AvatarPreviousPanel } from "@components/Avatar/AvatarPreviousPanel";
import {
  type AvatarStudioTab,
  AvatarStudioTabs,
  isAvatarStudioTab,
} from "@components/Avatar/AvatarStudioTabs";
import { Button } from "@components/Button";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { ImageFormat, type APIPrivateUser } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useScaledAvatarEditorSizes } from "@utils/accessibilityLayout";
import { getErrorMessage } from "@utils/errors";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, ScrollView } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const TAB_DESCRIPTION_KEYS = {
  upload: "profile.methodUploadDescriptionMobile",
  draw: "profile.methodDrawDescription",
  avatars: "profile.methodDefaultsDescription",
  previous: "profile.methodPreviousDescription",
} as const;

const TAB_TITLE_KEYS = {
  upload: "profile.methodUpload",
  draw: "profile.methodDraw",
  avatars: "profile.methodAvatars",
  previous: "profile.methodPrevious",
} as const;

export default observer(function AvatarEditorScreen() {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { back } = useAppNavigation();
  const { method } = useLocalSearchParams<{ method?: string }>();
  const account = app.account;
  const avatarSizes = useScaledAvatarEditorSizes();

  const [tab, setTab] = useState<AvatarStudioTab>(
    isAvatarStudioTab(method) ? method : "upload",
  );
  const [saving, setSaving] = useState(false);
  const [drawOpen, setDrawOpen] = useState(false);
  const [drawDraftId, setDrawDraftId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!account) return null;

  const applyAvatar = async (
    request: () => Promise<APIPrivateUser>,
    fallbackMessage: string,
  ) => {
    setSaving(true);
    setErrorMessage(null);

    try {
      const updated = await request();
      account.update(updated);
      back();
    } catch (error) {
      setErrorMessage(getErrorMessage(error, fallbackMessage));
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatarFile = (uri: string, mime = "image/png") =>
    applyAvatar(() => {
      const formData = new FormData();
      formData.append("avatar", {
        uri,
        type: mime,
        name: "avatar.png",
      } as unknown as Blob);
      return app.rest.patchFormData<APIPrivateUser>("@me", formData);
    }, t("profile.failedUploadAvatar"));

  const uploadFromLibrary = () => {
    ImagePicker.openPicker({
      mediaType: "photo",
      cropping: true,
      width: 512,
      height: 512,
    })
      .then((image) => uploadAvatarFile(image.path, image.mime ?? "image/jpeg"))
      .catch(() => {
        return;
      })
      .finally(() => {
        void ImagePicker.clean();
      });
  };

  const saveDefaultAvatar = (type: number, color: string | null) =>
    void applyAvatar(
      () =>
        app.rest.patch<APIPrivateUser>("@me", {
          defaultAvatar: { type, color },
          avatar: null,
        }),
      t("profile.failedUpdateAvatar"),
    );

  const savePreviousAvatar = (avatar: string) =>
    void applyAvatar(
      () => app.rest.patch<APIPrivateUser>("@me", { avatar }),
      t("profile.failedRestoreAvatar"),
    );

  const openDrawEditor = (draftId?: string) => {
    setDrawDraftId(draftId ?? null);
    setDrawOpen(true);
  };

  const changeTab = (nextTab: AvatarStudioTab) => {
    setErrorMessage(null);
    setTab(nextTab);
  };

  return (
    <SettingsScreen
      title={t("profile.avatarStudio")}
      contentStyle={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
      >
        <Box style={{ alignItems: "center", paddingVertical: 4 }}>
          <Image
            accessibilityLabel={t("profile.currentAvatar")}
            source={{
              uri:
                account.avatarUrl ??
                account.constructAvatarUrl(
                  false,
                  "light",
                  128,
                  ImageFormat.PNG,
                ),
            }}
            style={{
              width: avatarSizes.current,
              height: avatarSizes.current,
              borderRadius: 999,
            }}
          />
        </Box>

        <AvatarStudioTabs tab={tab} onTabChange={changeTab} disabled={saving} />

        <SettingsSection
          title={t(TAB_TITLE_KEYS[tab])}
          description={t(TAB_DESCRIPTION_KEYS[tab])}
        >
          {tab === "upload" && (
            <Button
              color="primary"
              disabled={saving}
              onPress={uploadFromLibrary}
            >
              {saving ? t("expressions.uploading") : t("profile.uploadAvatar")}
            </Button>
          )}
          {tab === "draw" && (
            <Button
              color="primary"
              disabled={saving}
              onPress={() => openDrawEditor()}
            >
              {t("profile.avatar.draw.drawAvatarTitle")}
            </Button>
          )}
          {tab === "avatars" && (
            <AvatarDefaultsPanel saving={saving} onSave={saveDefaultAvatar} />
          )}
          {tab === "previous" && (
            <AvatarPreviousPanel
              saving={saving}
              onSave={savePreviousAvatar}
              onError={setErrorMessage}
            />
          )}
        </SettingsSection>

        {tab === "draw" && (
          <AvatarDrawDraftsSection
            embossed={app.settings?.preferEmbossed}
            onOpenDraft={(draftId) => openDrawEditor(draftId)}
          />
        )}

        {errorMessage && (
          <Typography level="body-sm" color="danger" variant="plain">
            {errorMessage}
          </Typography>
        )}
      </ScrollView>

      <AvatarDrawEditor
        visible={drawOpen}
        initialDraftId={drawDraftId}
        onClose={() => {
          setDrawOpen(false);
          setDrawDraftId(null);
        }}
        onUploaded={() => back()}
      />
    </SettingsScreen>
  );
});
