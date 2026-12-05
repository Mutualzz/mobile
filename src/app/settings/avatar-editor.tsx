import { AvatarDefaultsPanel } from "@components/Avatar/AvatarDefaultsPanel";
import { AvatarDrawDraftsSection } from "@components/Avatar/AvatarDrawDraftsSection";
import { AvatarPreviousPanel } from "@components/Avatar/AvatarPreviousPanel";
import {
  type AvatarStudioTab,
  AvatarStudioTabs,
  isAvatarStudioTab,
} from "@components/Avatar/AvatarStudioTabs";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import type { APIPrivateUser } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { getErrorMessage } from "@utils/errors";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const TAB_DESCRIPTION_KEYS = {
  upload: "profile.methodUploadDescriptionMobile",
  draw: "profile.methodDrawDescription",
  avatars: "profile.methodDefaultsDescription",
  previous: "profile.methodPreviousDescription",
} as const;

const AVATAR_PREVIEWS = [
  { labelKey: "profile.previewMemberList", size: 32 },
  { labelKey: "profile.previewSidebar", size: 48 },
  { labelKey: "profile.previewMessages", size: 40 },
  { labelKey: "profile.previewProfile", size: 72 },
] as const;

const TAB_TITLE_KEYS = {
  upload: "profile.methodUpload",
  draw: "profile.methodDraw",
  avatars: "profile.methodAvatars",
  previous: "profile.methodPrevious",
} as const;

export default observer(function AvatarEditorScreen() {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { back, navigate } = useAppNavigation();
  const { method } = useLocalSearchParams<{ method?: string }>();
  const account = app.account;

  const [tab, setTab] = useState<AvatarStudioTab>(
    isAvatarStudioTab(method) ? method : "upload",
  );
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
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

  const openDrawEditor = (draftId?: string) =>
    navigate(
      draftId
        ? `/settings/avatar-draw?draftId=${encodeURIComponent(draftId)}`
        : "/settings/avatar-draw",
    );

  const removeAvatar = async () => {
    setRemoving(true);
    try {
      const updated = await app.rest.patch<APIPrivateUser>("@me", {
        avatar: null,
      });
      account.update(updated);
      app.toasts.success(t("profile.avatarRemoved"));
    } catch {
      app.toasts.error(t("profile.failedRemoveAvatar"));
    } finally {
      setRemoving(false);
    }
  };

  const changeTab = (nextTab: AvatarStudioTab) => {
    setErrorMessage(null);
    setTab(nextTab);
  };

  return (
    <SettingsScreen
      title={t("account.editAvatar")}
      contentStyle={{ flex: 1 }}
      headerRight={
        <Button
          color="danger"
          size="sm"
          disabled={!account.avatar || removing}
          onPress={() => void removeAvatar()}
        >
          {t("profile.remove")}
        </Button>
      }
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
      >
        <Paper variant="soft" style={styles.previewCard}>
          <UserAvatar user={account} size={128} badge />
          <Typography level="body-xs" textColor="muted">
            {account.displayName}
          </Typography>
          <Box style={styles.previewSizes}>
            {AVATAR_PREVIEWS.map((preview) => (
              <Box key={preview.labelKey} style={styles.previewSize}>
                <UserAvatar user={account} size={preview.size} />
                <Typography level="body-xs" textColor="muted">
                  {t(preview.labelKey)}
                </Typography>
              </Box>
            ))}
          </Box>
        </Paper>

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
              {t("profile.methodDraw")}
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
    </SettingsScreen>
  );
});

const styles = StyleSheet.create({
  previewCard: {
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  previewSizes: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    alignSelf: "stretch",
    gap: 8,
    marginTop: 4,
  },
  previewSize: {
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
});
