import { ProfileWidgetsEditorView } from "@components/Profile/widgets/editor/ProfileWidgetsEditorView";
import { getSpaceWidgetsSession } from "@components/Profile/widgets/editor/spaceWidgetsSession";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";

export const SpaceProfileWidgetsScreen = observer(() => {
  const app = useAppStore();
  const { back, navigate } = useAppNavigation();
  const session = getSpaceWidgetsSession();
  const account = app.account;

  useEffect(() => {
    if (!session) back();
  }, [session, back]);

  if (!session || !account) return null;

  return (
    <ProfileWidgetsEditorView
      blocks={session.blocks}
      onChangeBlocks={session.changeBlocks}
      profile={session.profile}
      account={account}
      desktopBlockIds={session.desktopBlockIds}
      mainBlocks={session.mainBlocks}
      history={session.history}
      saving={session.saving}
      canSave={session.canSave}
      onSave={session.save}
      onPreview={() => navigate("/settings/space-profile-preview")}
    />
  );
});
