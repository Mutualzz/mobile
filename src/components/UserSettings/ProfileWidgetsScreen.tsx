import { ProfileWidgetsEditorView } from "@components/Profile/widgets/editor/ProfileWidgetsEditorView";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { useSaveProfileDraft } from "@hooks/useSaveProfileDraft";
import { formFromProfile } from "@utils/profileEditorForm";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";

export const ProfileWidgetsScreen = observer(() => {
  const app = useAppStore();
  const { back, navigate } = useAppNavigation();
  const saveDraft = useSaveProfileDraft();
  const editor = app.profileEditor;
  const account = app.account;
  const profile = account ? app.profiles.get(account.id) : undefined;
  const form = editor.form;

  useEffect(() => {
    if (!form) back();
  }, [form, back]);

  if (!account || !profile || !form) return null;

  const hasUnsavedChanges =
    JSON.stringify(form) !== JSON.stringify(formFromProfile(profile));

  return (
    <ProfileWidgetsEditorView
      blocks={form.mobileBlocks}
      onChangeBlocks={editor.updateMobileBlocks}
      profile={profile}
      account={account}
      desktopBlockIds={new Set(form.blocks.map((block) => block.id))}
      history={{
        canUndo: editor.canUndo,
        canRedo: editor.canRedo,
        undo: editor.undo,
        redo: editor.redo,
      }}
      saving={editor.saving}
      canSave={hasUnsavedChanges}
      onSave={() => void saveDraft()}
      onPreview={() => navigate("/settings/profile-preview")}
    />
  );
});
