import { ProfileBackgroundImageFields } from "@components/Profile/editor/ProfileBackgroundImageFields";
import { ColorInput } from "@components/ColorInput";
import { Button } from "@components/Button";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { ProfileBackgroundLayer } from "@components/Profile/shared/ProfileBackgroundLayer";
import { ProfileBlockImage } from "@components/Profile/shared/ProfileBlockImage";
import {
  clearSpaceWidgetsSession,
  setSpaceWidgetsSession,
  type SpaceWidgetsSession,
} from "@components/Profile/widgets/editor/spaceWidgetsSession";
import { useAppNavigation } from "@hooks/useAppNavigation";
import {
  prepareMobileBlocksForSave,
  validateMobileBlocksForSave,
} from "@components/Profile/widgets/editor/profileWidgetEditor.utils";
import {
  applyMobileWidgets,
  widgetsFromProfile,
  type ProfileMobileWidget,
} from "@components/Profile/widgets/profileWidgetModel";
import {
  SettingsActionRow,
  SettingsScroll,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { useLeaveWithoutSavingGuard } from "@hooks/useLeaveWithoutSavingGuard";
import { useAppStore } from "@hooks/useStores";
import {
  type APIBadgeSettings,
  type APIDisplayNameStyle,
  type APITypingEmojis,
  type TypingEmojiAnimation,
  type APIMobileProfileBlock,
  type APIProfileMobileLayoutEntry,
  type APIProfileBlock,
  type APIProfileMusic,
  type APISpaceMemberProfileSnapshot,
  type APIProfileTheme,
  type ProfileBackgroundImageFit,
  CDNRoutes,
  ImageFormat,
} from "@mutualzz/types";
import { ProfileStyleRows } from "@components/Profile/editor/ProfileStyleRows";
import {
  ProfileVersionHistoryPage,
  type ProfileVersionEntry,
} from "@components/Profile/editor/ProfileVersionHistoryPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { useDraftHistory } from "@hooks/useDraftHistory";
import { useSheet } from "@hooks/useSheet";
import { mergeSpaceProfile } from "@mutualzz/client";
import {
  ClockCounterClockwiseIcon,
  EyeIcon,
  SquaresFourIcon,
} from "phosphor-react-native";
import {
  buildProfileMusicSaveFields,
  createProfileMusicDraft,
  EMPTY_PROFILE_MUSIC_DRAFT,
  type ProfileMusicDraft,
  sameProfileMusicDraft,
} from "@utils/profileMusic";
import type { ColorLike } from "@mutualzz/ui-core";
import { Box, CircularProgress, Input, Typography } from "@mutualzz/ui-native";
import {
  SPACE_BIO_MAX_LENGTH,
  SPACE_NICKNAME_MAX_LENGTH,
  SPACE_PRONOUNS_MAX_LENGTH,
} from "@mutualzz/validators";
import type { SpaceProfileSavePayload } from "@stores/Profile.store";
import { REST } from "@stores/REST.store";
import type { Space } from "@stores/objects/Space";
import type { UserProfile } from "@stores/objects/UserProfile";
import { useQuery } from "@tanstack/react-query";
import { useScaledProfilePreviewHeight } from "@utils/accessibilityLayout";
import { getErrorMessage } from "@utils/errors";
import { findCustomEmojiByLabel } from "@utils/expressions";
import { expandCustomEmojiShortcodes } from "@utils/markdown/composerQueries";
import type { Selection } from "@utils/markdown/types";
import { pickProfileImageAsset } from "@utils/profileImagePicker";
import { observer } from "mobx-react-lite";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

interface SpaceProfileForm {
  nickname: string;
  avatar: string | null;
  banner: string | null;
  bio: string;
  pronouns: string;
  backgroundColor: string;
  backgroundImage: string | null;
  backgroundImageFit: ProfileBackgroundImageFit | null;
  pageFontFamily: string;
  theme: APIProfileTheme | null;
  displayNameStyle: APIDisplayNameStyle | null;
  typingEmojis: APITypingEmojis | null;
  typingEmojiAnimation: TypingEmojiAnimation | null;
  typingText: string | null;
  badgeSettings: APIBadgeSettings | null;
  music: ProfileMusicDraft;
  mobileBlocks: ProfileMobileWidget[];
  baseBlocks: APIProfileBlock[];
  blocksOverride?: APIProfileBlock[] | null;
}

type SpaceProfileSettingId =
  | "banner"
  | "bio"
  | "pronouns"
  | "nameStyle"
  | "typingEmojis"
  | "theme"
  | "background"
  | "pageFont"
  | "music"
  | "badges"
  | "layout"
  | "widgets";

const SETTING_ORDER: SpaceProfileSettingId[] = [
  "banner",
  "bio",
  "pronouns",
  "nameStyle",
  "typingEmojis",
  "theme",
  "background",
  "pageFont",
  "music",
  "badges",
  "layout",
  "widgets",
];

const formFromProfile = (
  profile: {
    banner?: string | null;
    bio?: string | null;
    pronouns?: string | null;
    backgroundColor?: string | null;
    backgroundImage?: string | null;
    backgroundImageFit?: ProfileBackgroundImageFit | null;
    pageFontFamily?: string | null;
    theme?: APIProfileTheme | null;
    displayNameStyle?: APIDisplayNameStyle | null;
    typingEmojis?: APITypingEmojis | null;
    typingEmojiAnimation?: TypingEmojiAnimation | null;
    typingText?: string | null;
    badgeSettings?: APIBadgeSettings | null;
    profileMusic?: APIProfileMusic | null;
    blocks?: APIProfileBlock[] | null;
    mobileLayout?: APIProfileMobileLayoutEntry[] | null;
  },
  nickname: string,
  avatar: string | null,
): SpaceProfileForm => {
  const { blocks, widgets } = widgetsFromProfile(profile);
  return {
  nickname,
  avatar,
  banner: profile.banner ?? null,
  bio: profile.bio ?? "",
  pronouns: profile.pronouns ?? "",
  backgroundColor: profile.backgroundColor ?? "",
  backgroundImage: profile.backgroundImage ?? null,
  backgroundImageFit: profile.backgroundImageFit ?? null,
  pageFontFamily: profile.pageFontFamily ?? "",
  theme: profile.theme ?? null,
  displayNameStyle: profile.displayNameStyle ?? null,
  typingEmojis: profile.typingEmojis ?? null,
  typingEmojiAnimation: profile.typingEmojiAnimation ?? null,
  typingText: profile.typingText ?? null,
  badgeSettings: profile.badgeSettings ?? null,
  music: createProfileMusicDraft(profile.profileMusic),
  mobileBlocks: widgets,
  baseBlocks: blocks,
  };
};

const SpaceWidgetsSessionBridge = ({
  session,
}: {
  session: SpaceWidgetsSession;
}) => {
  useEffect(() => {
    setSpaceWidgetsSession(session);
  }, [session]);

  useEffect(
    () => () => clearSpaceWidgetsSession(session.spaceId),
    [session.spaceId],
  );

  return null;
};

const sameValue = (first: unknown, second: unknown) =>
  JSON.stringify(first ?? null) === JSON.stringify(second ?? null);

interface Props {
  space: Space;
  mainProfile: UserProfile;
  header?: ReactNode;
  onUnsavedChange: (unsaved: boolean) => void;
  onLoadFailed: () => void;
  onHistoryChange: (history: ProfileEditorHistory | null) => void;
}

export interface ProfileEditorHistory {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

export const SpaceProfileEditor = observer(
  ({
    space,
    mainProfile,
    header,
    onUnsavedChange,
    onLoadFailed,
    onHistoryChange,
  }: Props) => {
    const { show: showSheet } = useSheet();
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { navigate } = useAppNavigation();
    const userId = mainProfile.userId;
    const member = space.members.get(userId) ?? null;
    const bannerPreviewHeight = useScaledProfilePreviewHeight(120);
    const bioMinHeight = useScaledProfilePreviewHeight(120);
    const canChangeNickname =
      !!member &&
      (member.hasPermission("ChangeNickname") ||
        member.hasPermission("ManageNicknames"));

    const { isSuccess, isError } = useQuery({
      queryKey: ["space-profile", space.id, userId, "edit"],
      retry: 1,
      queryFn: async () =>
        (await app.profiles.fetchOwnSpaceProfile(space.id)) ?? null,
    });

    const spaceProfile = app.profiles.getSpaceProfile(space.id, userId);
    const ready = (!!spaceProfile || isSuccess) && !!member;

    const mainForm = formFromProfile(mainProfile, "", null);
    const buildInitialForm = () =>
      formFromProfile(
        app.profiles.getMergedSpaceProfile(space.id, userId) ?? mainProfile,
        member?.nickname ?? "",
        member?.avatar ?? null,
      );

    const [initialForm, setInitialForm] = useState<SpaceProfileForm | null>(
      null,
    );
    const {
      draft: form,
      setDraft: setForm,
      resetDraft,
      undo,
      redo,
      canUndo,
      canRedo,
    } = useDraftHistory<SpaceProfileForm>();
    const [bioSelection, setBioSelection] = useState<Selection>({
      start: 0,
      end: 0,
    });
    const [uploading, setUploading] = useState<"avatar" | "banner" | null>(
      null,
    );
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
      if (!ready || form) return;
      const nextForm = buildInitialForm();
      setInitialForm(nextForm);
      resetDraft(nextForm);
    }, [ready]);

    useEffect(() => {
      if (!isError || spaceProfile) return;
      app.toasts.error(t("profile.spaceProfile.loadFailed"));
      onLoadFailed();
    }, [isError]);

    const unsaved =
      !!form &&
      !!initialForm &&
      JSON.stringify(form) !== JSON.stringify(initialForm);

    useLeaveWithoutSavingGuard(unsaved);

    useEffect(() => {
      onUnsavedChange(unsaved);
    }, [unsaved]);

    useEffect(() => () => onUnsavedChange(false), []);

    useEffect(() => {
      onHistoryChange({ canUndo, canRedo, undo, redo });
    }, [canUndo, canRedo, undo, redo]);

    useEffect(() => () => onHistoryChange(null), []);

    if (!form) {
      return (
        <SettingsScroll>
          {header}
          <Box style={styles.loading}>
            <CircularProgress size={24} />
          </Box>
        </SettingsScroll>
      );
    }

    const patchForm = (patch: Partial<SpaceProfileForm>) =>
      setForm((current) => (current ? { ...current, ...patch } : current));

    const isOverridden = (settingId: SpaceProfileSettingId) => {
      switch (settingId) {
        case "banner":
          return form.banner !== mainForm.banner;
        case "bio":
          return form.bio !== mainForm.bio;
        case "pronouns":
          return form.pronouns !== mainForm.pronouns;
        case "background":
          return (
            form.backgroundColor !== mainForm.backgroundColor ||
            form.backgroundImage !== mainForm.backgroundImage ||
            form.backgroundImageFit !== mainForm.backgroundImageFit
          );
        case "pageFont":
          return form.pageFontFamily !== mainForm.pageFontFamily;
        case "music":
          return !sameProfileMusicDraft(form.music, mainForm.music);
        case "theme":
          return !sameValue(form.theme, mainForm.theme);
        case "nameStyle":
          return !sameValue(form.displayNameStyle, mainForm.displayNameStyle);
        case "typingEmojis":
          return (
            !sameValue(form.typingEmojis, mainForm.typingEmojis) ||
            form.typingEmojiAnimation !== mainForm.typingEmojiAnimation ||
            form.typingText !== mainForm.typingText
          );
        case "badges":
          return !sameValue(form.badgeSettings, mainForm.badgeSettings);
        case "layout":
          return form.blocksOverride === undefined
            ? spaceProfile?.blocks != null
            : form.blocksOverride !== null;
        case "widgets":
          return !sameValue(form.mobileBlocks, mainForm.mobileBlocks);
      }
    };

    const resetSetting = (settingId: SpaceProfileSettingId) => {
      switch (settingId) {
        case "banner":
          return patchForm({ banner: mainForm.banner });
        case "bio":
          return patchForm({ bio: mainForm.bio });
        case "pronouns":
          return patchForm({ pronouns: mainForm.pronouns });
        case "background":
          return patchForm({
            backgroundColor: mainForm.backgroundColor,
            backgroundImage: mainForm.backgroundImage,
            backgroundImageFit: mainForm.backgroundImageFit,
          });
        case "pageFont":
          return patchForm({ pageFontFamily: mainForm.pageFontFamily });
        case "music":
          return patchForm({ music: mainForm.music });
        case "theme":
          return patchForm({ theme: mainForm.theme });
        case "nameStyle":
          return patchForm({ displayNameStyle: mainForm.displayNameStyle });
        case "typingEmojis":
          return patchForm({
            typingEmojis: mainForm.typingEmojis,
            typingEmojiAnimation: mainForm.typingEmojiAnimation,
            typingText: mainForm.typingText,
          });
        case "badges":
          return patchForm({ badgeSettings: mainForm.badgeSettings });
        case "layout":
        case "widgets":
          return patchForm({
            blocksOverride: null,
            mobileBlocks: mainForm.mobileBlocks,
            baseBlocks: mainForm.baseBlocks,
          });
      }
    };

    const resetAll = () => {
      setForm(
        {
          ...mainForm,
          nickname: form.nickname,
          avatar: form.avatar,
          blocksOverride: null,
        },
        { separate: true },
      );
    };

    const customisedSettings = SETTING_ORDER.filter(isOverridden);

    const restoreVersion = (version: ProfileVersionEntry) => {
      const snapshot = version.profile as APISpaceMemberProfileSnapshot;
      setForm(
        {
          ...formFromProfile(
            mergeSpaceProfile(mainProfile, snapshot, snapshot),
            snapshot.nickname ?? "",
            snapshot.avatar ?? null,
          ),
          blocksOverride: snapshot.blocks ?? null,
        },
        { separate: true },
      );
    };

    const openVersionHistory = () =>
      showSheet(
        <ProfileVersionHistoryPage
          spaceId={space.id}
          onRestore={restoreVersion}
        />,
        {
          key: "space-profile-versions",
          title: t("profile.inspector.rail.history"),
        },
      );

    const uploadImage = async (kind: "avatar" | "banner") => {
      if (uploading) return;

      try {
        const image = await pickProfileImageAsset(
          kind === "avatar"
            ? { cropWidth: 512, cropHeight: 512 }
            : { cropWidth: 1200, cropHeight: 400 },
        );
        if (!image) return;

        setUploading(kind);
        setError(null);

        try {
          const result = await app.profiles.uploadAsset(
            kind === "avatar" ? "image" : "banner",
            { uri: image.path, type: image.mime, name: image.name },
          );
          patchForm(
            kind === "avatar"
              ? { avatar: result.hash }
              : { banner: result.hash },
          );
        } catch (uploadError) {
          setError(
            getErrorMessage(
              uploadError,
              t("profile.spaceProfile.uploadFailed"),
            ),
          );
        } finally {
          setUploading(null);
          void ImagePicker.clean();
        }
      } catch (pickError) {
        setError(
          getErrorMessage(pickError, t("profile.spaceProfile.uploadFailed")),
        );
      }
    };

    const fail = (message: string) => {
      setError(message);
      return message;
    };

    const save = async (): Promise<string | null> => {
      if (saving || !initialForm) return null;

      if (form.bio.length > SPACE_BIO_MAX_LENGTH) {
        return fail(
          t("profile.spaceProfile.bioTooLong", { count: SPACE_BIO_MAX_LENGTH }),
        );
      }

      if (form.pronouns.length > SPACE_PRONOUNS_MAX_LENGTH) {
        return fail(
          t("profile.spaceProfile.pronounsTooLong", {
            count: SPACE_PRONOUNS_MAX_LENGTH,
          }),
        );
      }

      const widgetsOverridden = isOverridden("widgets");
      const widgetsError = widgetsOverridden
        ? validateMobileBlocksForSave(form.mobileBlocks)
        : null;
      if (widgetsError) {
        return fail(widgetsError);
      }

      setSaving(true);
      setError(null);

      const backgroundOverridden = isOverridden("background");
      const musicOverridden = isOverridden("music");
      const expandedBio = expandCustomEmojiShortcodes(form.bio.trim(), (name) =>
        findCustomEmojiByLabel(app.expressions.all, name, userId),
      );

      const payload: SpaceProfileSavePayload = {
        ...(canChangeNickname
          ? { nickname: form.nickname.trim() || null }
          : {}),
        avatar: form.avatar,
        banner: isOverridden("banner") ? form.banner : null,
        bio: isOverridden("bio") ? expandedBio || null : null,
        pronouns: isOverridden("pronouns")
          ? form.pronouns.trim() || null
          : null,
        backgroundColor: backgroundOverridden
          ? form.backgroundColor.trim() || null
          : null,
        backgroundImage: backgroundOverridden ? form.backgroundImage : null,
        backgroundImageFit: backgroundOverridden
          ? form.backgroundImageFit
          : null,
        pageFontFamily: isOverridden("pageFont")
          ? form.pageFontFamily.trim() || null
          : null,
        theme: isOverridden("theme") ? form.theme : null,
        displayNameStyle: isOverridden("nameStyle")
          ? form.displayNameStyle
          : null,
        typingEmojis: isOverridden("typingEmojis") ? form.typingEmojis : null,
        typingEmojiAnimation: isOverridden("typingEmojis")
          ? form.typingEmojiAnimation
          : null,
        typingText: isOverridden("typingEmojis") ? form.typingText : null,
        badgeSettings: isOverridden("badges") ? form.badgeSettings : null,
        ...(!sameProfileMusicDraft(form.music, initialForm.music)
          ? musicOverridden
            ? buildProfileMusicSaveFields(form.music)
            : buildProfileMusicSaveFields(EMPTY_PROFILE_MUSIC_DRAFT)
          : {}),
        ...(widgetsOverridden
          ? applyMobileWidgets(
              form.baseBlocks,
              prepareMobileBlocksForSave(form.mobileBlocks),
            )
          : form.blocksOverride !== undefined
            ? {
                blocks: form.blocksOverride,
                ...(form.blocksOverride === null ? { mobileLayout: null } : {}),
              }
            : {}),
      };

      try {
        await app.profiles.saveSpaceProfile(space.id, payload);
        const savedForm = buildInitialForm();
        setInitialForm(savedForm);
        resetDraft(savedForm);
        app.toasts.success(t("profile.spaceProfile.saved"));
        return null;
      } catch (saveError) {
        return fail(
          getErrorMessage(saveError, t("profile.editor.failedSaveProfile")),
        );
      } finally {
        setSaving(false);
      }
    };

    const avatarPreviewUrl = form.avatar
      ? REST.makeCDNUrl(
          CDNRoutes.profileImage(userId, form.avatar, ImageFormat.WebP, 128),
        )
      : null;
    const bannerPreviewUrl = form.banner
      ? mainProfile.constructBannerUrlFrom(form.banner)
      : null;

    const changeWidgets = (
      update: (current: APIMobileProfileBlock[]) => APIMobileProfileBlock[],
      options?: { separate?: boolean },
    ) =>
      setForm(
        (current) =>
          current
            ? { ...current, mobileBlocks: update(current.mobileBlocks) }
            : current,
        options,
      );

    const mergedProfile =
      app.profiles.getMergedSpaceProfile(space.id, userId) ?? mainProfile;
    const shownWidgetCount = form.mobileBlocks.filter(
      (widget) => !widget.mobileHidden,
    ).length;

    const widgetsSession: SpaceWidgetsSession = {
      spaceId: space.id,
      blocks: form.mobileBlocks,
      mainBlocks: mainForm.mobileBlocks,
      desktopBlockIds: new Set(form.baseBlocks.map((block) => block.id)),
      profile: mainProfile,
      previewProfile: {
        userId,
        configured: true,
        backgroundColor: form.backgroundColor.trim() || null,
        backgroundImage: form.backgroundImage,
        backgroundImageFit: form.backgroundImageFit,
        banner: form.banner,
        bio: form.bio.trim() || null,
        pronouns: form.pronouns.trim() || null,
        pageFontFamily: form.pageFontFamily.trim() || null,
        theme: form.theme,
        displayNameStyle: form.displayNameStyle,
        badgeSettings: form.badgeSettings,
        profileMusic: mergedProfile.profileMusic,
        ...applyMobileWidgets(form.baseBlocks, form.mobileBlocks),
        updatedAt: mergedProfile.updatedAt,
      },
      member,
      history: { canUndo, canRedo, undo, redo },
      saving,
      canSave: unsaved,
      changeBlocks: changeWidgets,
      save: () =>
        void save().then((message) => {
          if (message) app.toasts.error(message);
        }),
    };

    return (
      <SettingsScroll>
        <SpaceWidgetsSessionBridge session={widgetsSession} />
        {header}

        <Typography level="body-sm" textColor="muted">
          {t("profile.spaceProfile.hint")}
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
            onPress={() => navigate("/settings/space-profile-widgets")}
          />
          <SheetRow
            label={t("profile.preview")}
            description={t("profile.editor.previewHint")}
            icon={EyeIcon}
            caret
            onPress={() => navigate("/settings/space-profile-preview")}
          />
        </SettingsSection>

        <SettingsSection title={t("profile.spaceProfile.nickname")}>
          <Input
            value={form.nickname}
            onChangeText={(next) =>
              patchForm({ nickname: next.slice(0, SPACE_NICKNAME_MAX_LENGTH) })
            }
            maxLength={SPACE_NICKNAME_MAX_LENGTH}
            disabled={!canChangeNickname}
            placeholder={app.account?.displayName ?? ""}
          />
          {!canChangeNickname ? (
            <Typography level="body-xs" textColor="muted">
              {t("profile.spaceProfile.nicknameNoPermission")}
            </Typography>
          ) : null}
        </SettingsSection>

        <SettingsSection title={t("profile.spaceProfile.avatar")}>
          <Box style={styles.avatarRow}>
            {avatarPreviewUrl ? (
              <Image source={{ uri: avatarPreviewUrl }} style={styles.avatar} />
            ) : null}
            <Button
              color="neutral"
              size="sm"
              disabled={uploading !== null}
              onPress={() => void uploadImage("avatar")}
            >
              {uploading === "avatar"
                ? t("expressions.uploading")
                : t("profile.spaceProfile.upload")}
            </Button>
            {form.avatar ? (
              <Button
                color="neutral"
                size="sm"
                variant="plain"
                onPress={() => patchForm({ avatar: null })}
              >
                {t("profile.spaceProfile.remove")}
              </Button>
            ) : null}
          </Box>
          <Typography level="body-xs" textColor="muted">
            {t("profile.spaceProfile.avatarHint")}
          </Typography>
        </SettingsSection>

        <SettingsSection title={t("profile.editor.banner")}>
          {bannerPreviewUrl ? (
            <ProfileBlockImage
              uri={bannerPreviewUrl}
              assetHash={form.banner}
              style={{
                width: "100%",
                height: bannerPreviewHeight,
                borderRadius: 8,
              }}
              resizeMode="cover"
            />
          ) : (
            <Box style={[styles.emptyBanner, { height: bannerPreviewHeight }]}>
              <Typography level="body-sm" textColor="muted">
                {t("profile.editor.noBannerYet")}
              </Typography>
            </Box>
          )}
          <Button
            color="neutral"
            disabled={uploading !== null}
            onPress={() => void uploadImage("banner")}
          >
            {uploading === "banner"
              ? t("expressions.uploading")
              : t("profile.editor.changeBanner")}
          </Button>
        </SettingsSection>

        <SettingsSection title={t("profile.editor.pronouns")}>
          <Input
            value={form.pronouns}
            onChangeText={(next) =>
              patchForm({ pronouns: next.slice(0, SPACE_PRONOUNS_MAX_LENGTH) })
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
              patchForm({ bio: next.slice(0, SPACE_BIO_MAX_LENGTH) })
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
          <Box style={styles.backgroundPreview}>
            <ProfileBackgroundLayer
              profile={mainProfile}
              backgroundColor={form.backgroundColor || null}
              backgroundImage={form.backgroundImage}
              backgroundImageFit={form.backgroundImageFit}
            />
          </Box>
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
          typingEmojiSpaceId={space.id}
          onTypingEmojisChange={patchForm}
          pageFont={form.pageFontFamily || null}
          onPageFontChange={(font) => patchForm({ pageFontFamily: font ?? "" })}
          badgeSettings={form.badgeSettings}
          onBadgeSettingsChange={(badgeSettings) =>
            patchForm({ badgeSettings })
          }
          music={form.music}
          onMusicChange={(music) => patchForm({ music })}
        />

        <SettingsSection title={t("profile.spaceProfile.customised")}>
          {customisedSettings.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("profile.spaceProfile.allMain")}
            </Typography>
          ) : (
            <>
              {customisedSettings.map((settingId) => (
                <SettingsActionRow
                  key={settingId}
                  title={t(`profile.spaceProfile.settings.${settingId}`)}
                  actionLabel={t("profile.spaceProfile.resetSetting")}
                  actionColor="neutral"
                  onPress={() => resetSetting(settingId)}
                />
              ))}
              <Button color="danger" variant="plain" onPress={resetAll}>
                {t("profile.spaceProfile.resetToMain")}
              </Button>
            </>
          )}
        </SettingsSection>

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

        <Button
          color="neutral"
          disabled={saving || !unsaved}
          onPress={() =>
            initialForm && setForm(initialForm, { separate: true })
          }
        >
          {t("profile.editor.discard")}
        </Button>

        <Button
          color="primary"
          disabled={saving || !unsaved}
          onPress={() => void save()}
        >
          {saving ? t("profile.saving") : t("profile.editor.saveProfile")}
        </Button>
      </SettingsScroll>
    );
  },
);

const styles = StyleSheet.create({
  loading: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  emptyBanner: {
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(127,127,127,0.15)",
  },
  backgroundPreview: {
    height: 72,
    borderRadius: 8,
    overflow: "hidden",
  },
});
