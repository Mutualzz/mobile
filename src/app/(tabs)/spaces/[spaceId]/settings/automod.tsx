import { SpaceAutoModSettings } from "@components/SpaceSettings/automod/SpaceAutoModSettings";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceAutoModSettingsPage = () => {
  const { t } = useTranslation("space");
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return (
    <SpaceSettingsScreen title={t("nav.pages.automod")}>
      <SpaceAutoModSettings space={space} />
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceAutoModSettingsPage);
