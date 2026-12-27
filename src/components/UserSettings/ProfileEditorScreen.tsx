import { useLatestRef } from "@hooks/useLatestRef";
import { ProfileBackgroundImageFields } from "@components/Profile/editor/ProfileBackgroundImageFields";
import { ColorInput } from "@components/ColorInput";
import { Button } from "@components/Button";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { ProfileSpacePickerPage } from "@components/UserSettings/ProfileSpacePickerPage";
import {
  type ProfileEditorHistory,
  SpaceProfileEditor,
} from "@components/UserSettings/SpaceProfileEditor";
import { useSheet } from "@hooks/useSheet";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import {
  SettingsScroll,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useLeaveWithoutSavingGuard } from "@hooks/useLeaveWithoutSavingGuard";
import { useAppStore } from "@hooks/useStores";
import { useSaveProfileDraft } from "@hooks/useSaveProfileDraft";
import { ProfileBackgroundLayer } from "@components/Profile/shared/ProfileBackgroundLayer";
import {
  formFromProfile,
  type MainProfileForm,
} from "@utils/profileEditorForm";
import {
  Box,
  CircularProgress,
  Input,
  Slider,
  Typography,
  hasOpenSheets,
} from "@mutualzz/ui-native";
import type { ColorLike } from "@mutualzz/ui-core";
import { useScaledProfilePreviewHeight } from "@utils/accessibilityLayout";
import { getErrorMessage } from "@utils/errors";
import { pickProfileImageAsset } from "@utils/profileImagePicker";
import ImagePicker from "react-native-image-crop-picker";
import { useQuery } from "@tanstack/react-query";
import type { UserProfile } from "@stores/objects/UserProfile";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler, StyleSheet, View } from "react-native";
import {
  ClockCounterClockwiseIcon,
  EyeIcon,
  SquaresFourIcon,
  UserCircleIcon,
} from "phosphor-react-native";
import type { APIUserProfileSnapshot } from "@mutualzz/types";
import { ProfileEditorHistoryControls } from "@components/Profile/editor/ProfileEditorHistoryControls";
import {
  ProfileVersionHistoryPage,
  type ProfileVersionEntry,
} from "@components/Profile/editor/ProfileVersionHistoryPage";
import { ProfileStyleRows } from "@components/Profile/editor/ProfileStyleRows";
import type { Selection } from "@utils/markdown/types";

const BIO_MAX_LENGTH = 2000;
const PRONOUNS_MAX_LENGTH = 32;

interface Props {
  initialSpaceId?: string | null;
}

export const ProfileEditorScreen = observer(({ initialSpaceId }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const account = app.account;
  const { back, navigate } = useAppNavigation();
  const { show: showSheet } = useSheet();
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(
    initialSpaceId ?? null,
  );
  const [spaceUnsaved, setSpaceUnsaved] = useState(false);
  const selectedSpace = selectedSpaceId
    ? app.spaces.get(selectedSpaceId)
    : undefined;

  const profileEditor = app.profileEditor;
  const { form, setForm, undo, redo, canUndo, canRedo } = profileEditor;
  const [spaceHistory, setSpaceHistory] = useState<ProfileEditorHistory | null>(
    null,
  );
  const [bioSelection, setBioSelection] = useState<Selection>({
    start: 0,
    end: 0,
  });
  const bioMinHeight = useScaledProfilePreviewHeight(120);
  const saving = profileEditor.saving;
  const saveDraft = useSaveProfileDraft();
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: fetchedProfile, isLoading } = useQuery({
    queryKey: ["profile-editor", account?.id],
    enabled: !!account?.id,
    queryFn: () => app.profiles.resolve(account!.id, true),
  });

  const profile = account?.id
    ? (app.profiles.get(account.id) ?? fetchedProfile)
    : undefined;

  const formSnapshot = JSON.stringify(form);

  const hasUnsavedChanges =
    !!profile &&
    !!form &&
    JSON.stringify(form) !== JSON.stringify(formFromProfile(profile));

  useLeaveWithoutSavingGuard(hasUnsavedChanges);

  useEffect(() => {
    if (selectedSpaceId && !selectedSpace) setSelectedSpaceId(null);
  }, [selectedSpaceId, selectedSpace]);

  const switchProfile = async (spaceId: string | null) => {
    const unsaved = selectedSpaceId ? spaceUnsaved : hasUnsavedChanges;
    if (unsaved) {
      const confirmed = await app.dialogs.confirm({
        title: t("profile.editor.leaveTitle"),
        description: t("profile.editor.leaveDescription"),
        confirmLabel: t("profile.editor.leaveConfirm"),
        cancelLabel: t("profile.editor.keepEditing"),
        danger: true,
      });
      if (!confirmed) return;
      if (!selectedSpaceId && profile) applyProfileToForm(profile);
    }
    setSpaceUnsaved(false);
    setSelectedSpaceId(spaceId);
  };

  const openSpacePicker = () => {
    showSheet(
      <ProfileSpacePickerPage
        selectedSpaceId={selectedSpaceId}
        onSelect={(spaceId) => void switchProfile(spaceId)}
      />,
      {
        key: "profile-space-picker",
        title: t("profile.spaceProfile.switcherLabel"),
      },
    );
  };

  const spacePicker = (
    <SettingsSection title={t("profile.spaceProfile.switcherLabel")}>
      <SheetRow
        label={selectedSpace?.name ?? t("profile.spaceProfile.mainProfile")}
        start={
          selectedSpace ? (
            <SpaceIcon space={selectedSpace} size={28} />
          ) : undefined
        }
        icon={selectedSpace ? undefined : UserCircleIcon}
        caret
        onPress={openSpacePicker}
      />
    </SettingsSection>
  );

  const handleBack = useCallback(() => {
    back();
  }, [back]);

  const handleBackRef = useLatestRef(handleBack);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (hasOpenSheets()) return false;
        handleBackRef.current();
        return true;
      },
    );
    return () => subscription.remove();
  }, [handleBackRef]);

  const applyProfileToForm = (source: UserProfile) =>
    profileEditor.load(formFromProfile(source));

  useEffect(() => {
    if (!profile) return;
    applyProfileToForm(profile);
  }, [profile?.userId]);

  useEffect(() => {
    if (!profile) return;
    if (profileEditor.appliedSnapshot === formSnapshot) {
      applyProfileToForm(profile);
    }
  }, [profile?.updatedAt]);

  if (!account) return null;

  const patchForm = (patch: Partial<MainProfileForm>) =>
    setForm((current) => (current ? { ...current, ...patch } : current));

  const restoreVersion = (version: ProfileVersionEntry) => {
    const snapshot = version.profile as APIUserProfileSnapshot;
    setForm(formFromProfile(snapshot), { separate: true });
  };

  const openVersionHistory = () =>
    showSheet(<ProfileVersionHistoryPage onRestore={restoreVersion} />, {
      key: "profile-versions",
      title: t("profile.inspector.rail.history"),
    });

  const discardChanges = () => {
    if (!profile) return;
    setForm(formFromProfile(profile), { separate: true });
  };

  const resetToEmpty = async () => {
    const confirmed = await app.dialogs.confirm({
      title: t("profile.editor.resetTitle"),
      description: t("profile.editor.resetDescription"),
      confirmLabel: t("profile.editor.resetToEmpty"),
      danger: true,
    });
    if (!confirmed) return;

    try {
      const result = await app.profiles.save({
        bio: null,
        pronouns: null,
        banner: null,
        backgroundColor: null,
        backgroundImage: null,
        backgroundImageFit: null,
        theme: null,
        displayNameStyle: null,
        typingEmojis: null,
        typingEmojiAnimation: null,
        typingText: null,
        profileMusicUrl: null,
        profileMusicTrackId: null,
        profileMusicTrackSource: null,
        blocks: [],
        mobileLayout: [],
      });
      if (result) applyProfileToForm(result);
      app.toasts.success(t("profile.editor.resetSuccess"));
    } catch (resetError) {
      app.toasts.error(
        getErrorMessage(resetError, t("profile.editor.failedResetProfile")),
      );
    }
  };

  const headerBlock = form?.blocks.find((block) => block.type === "header");
  const shownWidgetCount =
    form?.mobileBlocks.filter((widget) => !widget.mobileHidden).length ?? 0;
  const bannerFocusY =
    headerBlock && headerBlock.type === "header"
      ? (headerBlock.bannerFocusY ?? 50)
      : null;

  const activeHistory: ProfileEditorHistory | null = selectedSpace
    ? spaceHistory
    : form
      ? { canUndo, canRedo, undo, redo }
      : null;

  const uploadBanner = async () => {
    if (uploadingBanner) return;

    try {
      const image = await pickProfileImageAsset({
        cropWidth: 1200,
        cropHeight: 400,
      });
      if (!image) return;

      setUploadingBanner(true);
      setError(null);

      try {
        const result = await app.profiles.uploadAsset("banner", {
          uri: image.path,
          type: image.mime,
          name: image.name,
        });

        patchForm({ banner: result.hash });
      } catch (e) {
        setError(getErrorMessage(e, t("profile.editor.failedUploadBanner")));
      } finally {
        setUploadingBanner(false);
        void ImagePicker.clean();
      }
    } catch (e) {
      setError(getErrorMessage(e, t("profile.editor.failedPickBanner")));
    }
  };

  const saveProfile = async () => {
    setError(null);
    const result = await saveDraft();
    if (!result.saved && result.error) setError(result.error);
  };

  return (
    <SettingsScreen
      title={t("profile.editor.mobileTitle")}
      onBack={handleBack}
      contentStyle={{ flex: 1 }}
      headerRight={
        activeHistory ? (
          <ProfileEditorHistoryControls
            canUndo={activeHistory.canUndo}
            canRedo={activeHistory.canRedo}
            onUndo={activeHistory.undo}
            onRedo={activeHistory.redo}
          />
        ) : undefined
      }
    >
      {(isLoading && !profile) || (!selectedSpace && !form) ? (
        <Box
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CircularProgress size={24} />
        </Box>
      ) : selectedSpace && profile ? (
        <SpaceProfileEditor
          key={selectedSpace.id}
          space={selectedSpace}
          mainProfile={profile}
          header={spacePicker}
          onUnsavedChange={setSpaceUnsaved}
          onLoadFailed={() => setSelectedSpaceId(null)}
          onHistoryChange={setSpaceHistory}
        />
      ) : form ? (
        <SettingsScroll>
          {spacePicker}

          <Typography level="body-sm" textColor="muted">
            {t("profile.editor.mobileDescription")}
          </Typography>

          <SettingsSection title={t("profile.editor.mobileWidgets")}>
            <SheetRow
              label={t("profile.editor.editWidgets")}
              description={
                shownWidgetCount > 0
                  ? t("profile.editor.widgetCount", {
                      count: shownWidgetCount,
                    })
                  : t("profile.editor.noWidgetsYet")
              }
              icon={SquaresFourIcon}
              caret
              onPress={() => navigate("/settings/profile-widgets")}
            />
            <SheetRow
              label={t("profile.preview")}
              description={t("profile.editor.previewHint")}
              icon={EyeIcon}
              caret
              onPress={() => navigate("/settings/profile-preview")}
            />
          </SettingsSection>

          <SettingsSection title={t("profile.editor.banner")}>
            <Button
              color="neutral"
              disabled={uploadingBanner}
              onPress={uploadBanner}
            >
              {uploadingBanner
                ? t("expressions.uploading")
                : t("profile.editor.changeBanner")}
            </Button>
            {bannerFocusY !== null ? (
              <View style={styles.bannerPosition}>
                <Typography level="body-sm" weight="bold">
                  {t("profile.editor.bannerPosition")}
                </Typography>
                <Typography level="body-xs" textColor="muted">
                  {t("profile.editor.bannerPositionHint")}
                </Typography>
                <Typography level="body-xs">
                  {t("profile.inspector.cropPosition", {
                    percent: Math.round(bannerFocusY),
                  })}
                </Typography>
                <Slider
                  min={0}
                  max={100}
                  step={1}
                  value={bannerFocusY}
                  onChange={(value) => {
                    const position = Array.isArray(value) ? value[0] : value;
                    patchForm({
                      blocks: form.blocks.map((block) =>
                        block.type === "header"
                          ? { ...block, bannerFocusY: position }
                          : block,
                      ),
                    });
                  }}
                />
              </View>
            ) : null}
          </SettingsSection>

          <SettingsSection title={t("profile.editor.pronouns")}>
            <Input
              value={form.pronouns}
              onChangeText={(next) =>
                patchForm({ pronouns: next.slice(0, PRONOUNS_MAX_LENGTH) })
              }
              placeholder={t("profile.editor.pronounsPlaceholder")}
            />
          </SettingsSection>

          <SettingsSection title={t("profile.editor.bio")}>
            <MarkdownInput
              paddingLeft={14}
              paddingRight={14}
              paddingTop={12}
              paddingBottom={12}
              value={form.bio}
              onChange={(next) =>
                patchForm({ bio: next.slice(0, BIO_MAX_LENGTH) })
              }
              selection={bioSelection}
              onChangeSelection={setBioSelection}
              enableMentions={false}
              enableEmojiAutocomplete
              placeholder={t("profile.editor.bioPlaceholder")}
              elevation={0}
              style={{ minHeight: bioMinHeight }}
            />
          </SettingsSection>

          <SettingsSection title={t("profile.editor.background")}>
            {profile ? (
              <Box
                style={{
                  height: 72,
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                <ProfileBackgroundLayer
                  profile={profile}
                  backgroundColor={form.backgroundColor || null}
                  backgroundImage={form.backgroundImage}
                  backgroundImageFit={form.backgroundImageFit}
                />
              </Box>
            ) : null}
            <ColorInput
              pickerTitle={t("profile.editor.background")}
              value={(form.backgroundColor || "#1a1a2e") as ColorLike}
              onChange={(color: ColorLike) =>
                patchForm({ backgroundColor: String(color) })
              }
              allowGradient
              showRandom
              fullWidth
            />
            {form.backgroundColor ? (
              <Button
                size="sm"
                color="neutral"
                variant="plain"
                onPress={() => patchForm({ backgroundColor: "" })}
              >
                {t("profile.inspector.resetBackgroundColor")}
              </Button>
            ) : null}
            <ProfileBackgroundImageFields
              backgroundImage={form.backgroundImage}
              backgroundImageFit={form.backgroundImageFit}
              onChange={patchForm}
            />
          </SettingsSection>

          <ProfileStyleRows
            theme={form.theme}
            onThemeChange={(theme) => patchForm({ theme })}
            nameStyle={form.displayNameStyle}
            onNameStyleChange={(displayNameStyle) =>
              patchForm({ displayNameStyle })
            }
            typingEmojis={form.typingEmojis}
            typingEmojiAnimation={form.typingEmojiAnimation}
            typingText={form.typingText}
            typingEmojiSpaceId={null}
            onTypingEmojisChange={patchForm}
            pageFont={form.pageFontFamily || null}
            onPageFontChange={(font) =>
              patchForm({ pageFontFamily: font ?? "" })
            }
            badgeSettings={form.badgeSettings}
            onBadgeSettingsChange={(badgeSettings) =>
              patchForm({ badgeSettings })
            }
            music={form.music}
            onMusicChange={(music) => patchForm({ music })}
          />

          <SettingsSection title={t("profile.inspector.rail.history")}>
            <SheetRow
              label={t("profile.inspector.rail.history")}
              icon={ClockCounterClockwiseIcon}
              caret
              onPress={openVersionHistory}
            />
          </SettingsSection>

          {error ? (
            <Typography level="body-sm" color="danger" variant="plain">
              {error}
            </Typography>
          ) : null}

          <Box style={{ flexDirection: "row", gap: 8 }}>
            <Button
              color="neutral"
              disabled={saving || !hasUnsavedChanges}
              onPress={discardChanges}
              expand
            >
              {t("profile.editor.discard")}
            </Button>
            <Button
              color="danger"
              variant="soft"
              disabled={saving}
              onPress={() => void resetToEmpty()}
              expand
            >
              {t("profile.editor.resetToEmpty")}
            </Button>
          </Box>

          <Button
            color="primary"
            disabled={saving || !profile}
            onPress={() => void saveProfile()}
            fullWidth
          >
            {saving ? t("profile.saving") : t("profile.editor.saveProfile")}
          </Button>
        </SettingsScroll>
      ) : null}
    </SettingsScreen>
  );
});

const styles = StyleSheet.create({
  bannerPosition: {
    gap: 6,
    marginTop: 4,
  },
});
