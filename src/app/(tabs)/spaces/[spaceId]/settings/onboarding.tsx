import { SpaceOnboardingSettings } from "@components/SpaceSettings/onboarding/SpaceOnboardingSettings";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceOnboardingSettingsPage = () => {
  const { t } = useTranslation("space");
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return (
    <SpaceSettingsScreen title={t("nav.pages.onboarding")}>
      <SpaceOnboardingSettings space={space} />
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceOnboardingSettingsPage);
