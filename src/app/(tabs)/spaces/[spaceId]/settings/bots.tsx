import { SpaceBotsSettings } from "@components/SpaceSettings/bots/SpaceBotsSettings";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceBotsSettingsPage = () => {
  const { t } = useTranslation("space");
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return (
    <SpaceSettingsScreen title={t("nav.pages.bots")}>
      <SpaceBotsSettings space={space} />
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceBotsSettingsPage);
