import { applyMobileWidgets } from "@components/Profile/widgets/profileWidgetModel";
import { Button } from "@components/Button";
import { useSpaceProfileView } from "@components/Profile/shared/useSpaceProfileView";
import { getSpaceWidgetsSession } from "@components/Profile/widgets/editor/spaceWidgetsSession";
import { UserProfileBody } from "@components/Profile/UserProfileBody";
import type { UserProfileViewState } from "@components/Profile/useUserProfileView";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import type { APITheme, APIUserProfile } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { Theme } from "@stores/objects/Theme";
import { UserProfile } from "@stores/objects/UserProfile";
import type { MainProfileForm } from "@utils/profileEditorForm";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

type PreviewMode = "page" | "popout";

const buildDraftProfile = (
  stored: UserProfile,
  form: MainProfileForm,
): UserProfile =>
  new UserProfile({
    userId: stored.userId,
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
    profileMusic: stored.profileMusic ?? null,
    ...applyMobileWidgets(form.blocks, form.mobileBlocks),
    updatedAt: stored.updatedAt,
  } as APIUserProfile);

const PreviewBody = observer(
  ({
    account,
    draftProfile,
    viewMember,
    onCustomizeWidgets,
    cosmetics,
  }: {
    account: AccountStore;
    draftProfile: UserProfile;
    viewMember?: SpaceMember;
    onCustomizeWidgets: () => void;
    cosmetics: "sheet" | "page";
  }) => {
    const baseSpaceView = useSpaceProfileView(account.id, null);
    const spaceView = viewMember
      ? { ...baseSpaceView, showingSpace: true }
      : baseSpaceView;
    const profileTheme = draftProfile.theme;
    const scopedTheme = useMemo(
      () =>
        profileTheme
          ? Theme.toEmotion({
              id: `profile-${profileTheme.sourceId}`,
              name: profileTheme.name,
              adaptive: false,
              type: profileTheme.type,
              style: profileTheme.style,
              colors: profileTheme.colors,
              typography: { colors: profileTheme.typographyColors },
            } as APITheme)
          : null,
      [profileTheme],
    );

    const view: UserProfileViewState = {
      isSelf: true,
      profileFetchDone: true,
      profileRestricted: false,
      profileLoading: false,
      mainProfile: draftProfile,
      displayProfile: draftProfile,
      spaceView,
      viewMember,
      scopedTheme,
    };

    return (
      <UserProfileBody
        user={account}
        view={view}
        onCustomizeWidgets={onCustomizeWidgets}
        cosmetics={cosmetics}
      />
    );
  },
);

export const ProfilePreviewScreen = observer(
  ({ scope = "main" }: { scope?: "main" | "space" }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { theme } = useTheme();
    const { back } = useAppNavigation();
    const [mode, setMode] = useState<PreviewMode>("page");
    const account = app.account;
    const stored = account ? app.profiles.get(account.id) : undefined;
    const form = app.profileEditor.form;
    const spaceSession = scope === "space" ? getSpaceWidgetsSession() : null;
    const missingSource = scope === "space" ? !spaceSession : !form;

    useEffect(() => {
      if (missingSource) back();
    }, [missingSource, back]);

    const spacePreviewProfile = spaceSession?.previewProfile;
    const draftProfile = useMemo(() => {
      if (scope === "space")
        return spacePreviewProfile
          ? new UserProfile(spacePreviewProfile)
          : null;
      return stored && form ? buildDraftProfile(stored, form) : null;
    }, [scope, spacePreviewProfile, stored, form]);

    if (!account || !draftProfile) return null;

    const toolbar = (
      <View style={styles.toolbar}>
        <Button
          size="sm"
          variant={mode === "page" ? "soft" : "plain"}
          accessibilityState={{ selected: mode === "page" }}
          onPress={() => setMode("page")}
        >
          {t("profile.editor.viewModes.page")}
        </Button>
        <Button
          size="sm"
          variant={mode === "popout" ? "soft" : "plain"}
          accessibilityState={{ selected: mode === "popout" }}
          onPress={() => setMode("popout")}
        >
          {t("profile.editor.viewModes.popout")}
        </Button>
      </View>
    );

    const body = (
      <PreviewBody
        account={account}
        draftProfile={draftProfile}
        viewMember={spaceSession?.member ?? undefined}
        onCustomizeWidgets={back}
        cosmetics={mode === "page" ? "page" : "sheet"}
      />
    );

    return (
      <SettingsScreen
        title={t("profile.preview")}
        safeTop
        contentStyle={styles.frame}
        headerRight={toolbar}
      >
        {mode === "page" ? (
          body
        ) : (
          <View
            style={[
              styles.popoutBackdrop,
              {
                backgroundColor: formatColor(theme.colors.neutral, {
                  alpha: 18,
                  format: "hexa",
                }),
              },
            ]}
          >
            <View
              style={[
                styles.popoutSheet,
                { backgroundColor: String(theme.colors.surface) },
              ]}
            >
              <View
                style={[
                  styles.grabber,
                  {
                    backgroundColor: formatColor(
                      theme.typography.colors.muted,
                      {
                        alpha: 50,
                        format: "hexa",
                      },
                    ),
                  },
                ]}
              />
              {body}
            </View>
          </View>
        )}
      </SettingsScreen>
    );
  },
);

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    overflow: "hidden",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  popoutBackdrop: {
    flex: 1,
    paddingTop: 56,
  },
  popoutSheet: {
    flex: 1,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: "hidden",
  },
  grabber: {
    alignSelf: "center",
    width: 36,
    height: 5,
    borderRadius: 3,
    marginVertical: 8,
  },
});
