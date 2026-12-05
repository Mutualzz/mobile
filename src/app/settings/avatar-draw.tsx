import { AvatarDrawEditor } from "@components/Avatar/AvatarDrawEditor";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const AvatarDrawRoute = () => {
  const { t } = useTranslation("settings");
  const { back } = useAppNavigation();
  const router = useRouter();
  const { draftId } = useLocalSearchParams<{ draftId?: string }>();

  return (
    <SettingsScreen title={t("profile.methodDraw")} safeTop>
      <AvatarDrawEditor
        initialDraftId={draftId ?? null}
        onClose={back}
        onUploaded={() => router.dismiss(2)}
      />
    </SettingsScreen>
  );
};

export default observer(AvatarDrawRoute);
