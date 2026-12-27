import {
  prepareMobileBlocksForSave,
  validateMobileBlocksForSave,
} from "@components/Profile/widgets/editor/profileWidgetEditor.utils";
import { applyMobileWidgets } from "@components/Profile/widgets/profileWidgetModel";
import { useAppStore } from "@hooks/useStores";
import { getErrorMessage } from "@utils/errors";
import { findCustomEmojiByLabel } from "@utils/expressions";
import { expandCustomEmojiShortcodes } from "@utils/markdown/composerQueries";
import { formFromProfile } from "@utils/profileEditorForm";
import {
  buildProfileMusicSaveFields,
  createProfileMusicDraft,
  sameProfileMusicDraft,
} from "@utils/profileMusic";
import { useTranslation } from "react-i18next";

export type SaveProfileDraftResult =
  | { saved: true }
  | { saved: false; error?: string };

export const useSaveProfileDraft = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();

  return async (): Promise<SaveProfileDraftResult> => {
    const editor = app.profileEditor;
    const account = app.account;
    const form = editor.form;
    const profile = account ? app.profiles.get(account.id) : undefined;
    if (editor.saving || !account || !profile || !form) return { saved: false };

    const mobileBlocksError = validateMobileBlocksForSave(form.mobileBlocks);
    if (mobileBlocksError) {
      app.toasts.error(mobileBlocksError);
      return { saved: false, error: mobileBlocksError };
    }

    editor.setSaving(true);
    try {
      const expandedBio = expandCustomEmojiShortcodes(form.bio.trim(), (name) =>
        findCustomEmojiByLabel(app.expressions.all, name, account.id),
      );
      const { blocks, mobileLayout } = applyMobileWidgets(
        form.blocks,
        prepareMobileBlocksForSave(form.mobileBlocks),
      );
      const musicChanged = !sameProfileMusicDraft(
        form.music,
        createProfileMusicDraft(profile.profileMusic),
      );

      const savedProfile = await app.profiles.save({
        bio: expandedBio || null,
        pronouns: form.pronouns.trim() || null,
        banner: form.banner,
        backgroundColor: form.backgroundColor.trim() || null,
        backgroundImage: form.backgroundImage,
        backgroundImageFit: form.backgroundImageFit,
        pageFontFamily: form.pageFontFamily.trim() || null,
        theme: form.theme,
        displayNameStyle: form.displayNameStyle,
        typingEmojis: form.typingEmojis,
        typingEmojiAnimation: form.typingEmojiAnimation,
        typingText: form.typingText,
        badgeSettings: form.badgeSettings,
        ...(musicChanged ? buildProfileMusicSaveFields(form.music) : {}),
        blocks,
        mobileLayout,
      });

      if (savedProfile) editor.load(formFromProfile(savedProfile));
      app.toasts.success(t("profile.editor.profileSaved"));
      return { saved: true };
    } catch (saveError) {
      const message = getErrorMessage(
        saveError,
        t("profile.editor.failedSaveProfile"),
      );
      app.toasts.error(message);
      return { saved: false, error: message };
    } finally {
      editor.setSaving(false);
    }
  };
};
