import { SpaceInsightsSettings } from "@components/SpaceSettings/insights/SpaceInsightsSettings";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceInsightsSettingsPage = () => {
  const { t } = useTranslation("space");
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return (
    <SpaceSettingsScreen
      title={t("nav.pages.insights")}
      contentStyle={{ flex: 1 }}
    >
      <SpaceInsightsSettings space={space} />
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceInsightsSettingsPage);
