import { Button } from "@components/Button";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { UserProfile } from "@stores/objects/UserProfile";
import { useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@utils/errors";
import type { Selection } from "@utils/markdown/types";
import {
  formFromProfile,
  type MainProfileForm,
} from "@utils/profileEditorForm";
import { pickProfileImageAsset } from "@utils/profileImagePicker";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import ImagePicker from "react-native-image-crop-picker";
import { OnboardingStepLayout } from "../OnboardingStepLayout";
import { OnboardingField } from "./OnboardingField";

const DISPLAY_NAME_MAX_LENGTH = 32;
const PRONOUNS_MAX_LENGTH = 32;
const BIO_MAX_LENGTH = 512;

const avatarMethods = [
  { method: "upload", labelKey: "profile.methodUpload" },
  { method: "draw", labelKey: "profile.methodDraw" },
  { method: "avatars", labelKey: "profile.methodAvatars" },
] as const;

const ProfileStepForm = observer(
  ({ account, profile }: { account: AccountStore; profile: UserProfile }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { navigate } = useAppNavigation();
    const editor = app.profileEditor;
    const form = editor.form;
    const [displayName, setDisplayName] = useState(account.globalName ?? "");
    const [uploadingBanner, setUploadingBanner] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [bioSelection, setBioSelection] = useState<Selection>({
      start: 0,
      end: 0,
    });

    useEffect(() => {
      editor.load(formFromProfile(profile));
      return () => editor.reset(null);
    }, [editor, profile]);

    const patchForm = (patch: Partial<MainProfileForm>) =>
      editor.setForm((current) =>
        current ? { ...current, ...patch } : current,
      );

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
        } catch (uploadError) {
          setError(
            getErrorMessage(
              uploadError,
              t("profile.editor.failedUploadBanner"),
            ),
          );
        } finally {
          setUploadingBanner(false);
          void ImagePicker.clean();
        }
      } catch (pickError) {
        setError(
          getErrorMessage(pickError, t("profile.editor.failedPickBanner")),
        );
      }
    };

    const save = async () => {
      if (!form) return false;
      setError(null);
      try {
        const trimmedName = displayName.trim();
        if (trimmedName && trimmedName !== account.globalName)
          await app.rest.patch("@me", { globalName: trimmedName });

        const savedProfile = await app.profiles.save({
          bio: form.bio.trim() || null,
          pronouns: form.pronouns.trim() || null,
          banner: form.banner,
          backgroundColor: form.backgroundColor.trim() || null,
          backgroundImage: form.backgroundImage,
          backgroundImageFit: form.backgroundImageFit,
          pageFontFamily: form.pageFontFamily.trim() || null,
          theme: form.theme,
          displayNameStyle: form.displayNameStyle,
          badgeSettings: form.badgeSettings,
          blocks: form.blocks,
          mobileBlocks: profile.mobileBlocks,
        });
        if (savedProfile) editor.load(formFromProfile(savedProfile));
        return !!savedProfile;
      } catch (saveError) {
        setError(
          getErrorMessage(saveError, t("profile.editor.failedSaveProfile")),
        );
        return false;
      }
    };

    return (
      <OnboardingStepLayout
        title={t("onboarding.steps.profile.title")}
        canSave={!!form && !uploadingBanner}
        onSave={save}
      >
        <View style={styles.group}>
          <Typography level="body-sm" weight={500}>
            {t("onboarding.steps.profile.avatar")}
          </Typography>
          <View style={styles.avatarRow}>
            <UserAvatar user={account} size={56} />
            <View style={styles.buttons}>
              {avatarMethods.map(({ method, labelKey }) => (
                <Button
                  key={method}
                  size="sm"
                  color="neutral"
                  variant="soft"
                  onPress={() =>
                    navigate({
                      pathname: "/settings/avatar-editor",
                      params: { method },
                    })
                  }
                >
                  {t(labelKey)}
                </Button>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.group}>
          <Typography level="body-sm" weight={500}>
            {t("profile.editor.banner")}
          </Typography>
          <View style={styles.buttons}>
            <Button
              size="sm"
              color="neutral"
              variant="soft"
              loading={uploadingBanner}
              onPress={() => void uploadBanner()}
            >
              {t("profile.methodUpload")}
            </Button>
            {form?.banner ? (
              <Button
                size="sm"
                color="neutral"
                variant="plain"
                disabled={uploadingBanner}
                onPress={() => patchForm({ banner: null })}
              >
                {t("profile.remove")}
              </Button>
            ) : null}
          </View>
        </View>

        <OnboardingField
          label={t("account.displayName")}
          placeholder={account.username}
          value={displayName}
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          onChangeText={(value) =>
            setDisplayName(value.slice(0, DISPLAY_NAME_MAX_LENGTH))
          }
        />

        <OnboardingField
          label={t("profile.editor.pronouns")}
          placeholder={t("profile.editor.pronounsPlaceholder")}
          value={form?.pronouns ?? ""}
          maxLength={PRONOUNS_MAX_LENGTH}
          onChangeText={(value) =>
            patchForm({ pronouns: value.slice(0, PRONOUNS_MAX_LENGTH) })
          }
        />

        <View style={styles.group}>
          <Typography level="body-sm" weight={500}>
            {t("profile.editor.bio")}
          </Typography>
          <MarkdownInput
            paddingLeft={14}
            paddingRight={14}
            paddingTop={12}
            paddingBottom={12}
            value={form?.bio ?? ""}
            onChange={(next) =>
              patchForm({ bio: next.slice(0, BIO_MAX_LENGTH) })
            }
            selection={bioSelection}
            onChangeSelection={setBioSelection}
            enableMentions={false}
            enableEmojiAutocomplete
            placeholder={t("profile.editor.bioPlaceholder")}
            elevation={0}
            style={styles.bio}
          />
        </View>

        {error ? (
          <Typography color="danger" variant="plain" level="body-sm">
            {error}
          </Typography>
        ) : null}

        <Button
          variant="soft"
          color="neutral"
          disabled={!form}
          onPress={() => navigate("/settings/profile-preview")}
        >
          {t("profile.preview")}
        </Button>
      </OnboardingStepLayout>
    );
  },
);

export const ProfileStep = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const account = app.account;

  const { data: profile, isError } = useQuery({
    queryKey: ["onboarding-profile", account?.id],
    enabled: !!account,
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const loadedProfile = await app.profiles.resolve(account!.id, true);
      if (!loadedProfile) throw new Error("Profile failed to load");
      return loadedProfile;
    },
  });

  if (account && profile)
    return <ProfileStepForm account={account} profile={profile} />;

  return (
    <OnboardingStepLayout
      title={t("onboarding.steps.profile.title")}
      description={
        isError ? t("onboarding.steps.profile.loadFailed") : undefined
      }
      canSave={false}
    />
  );
});

const styles = StyleSheet.create({
  group: {
    gap: 8,
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  buttons: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  bio: {
    minHeight: 88,
  },
});
