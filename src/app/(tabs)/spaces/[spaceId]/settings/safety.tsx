import { SpaceSafetySettings } from "@components/SpaceSettings/SpaceSafetySettings";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { spacePageTitleKeys } from "@mutualzz/i18n";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceSafetySettingsPage = () => {
  const { t } = useTranslation("space");
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return (
    <SpaceSettingsScreen
      title={t(spacePageTitleKeys.safety)}
      contentStyle={{ flex: 1 }}
    >
      <SpaceSafetySettings space={space} />
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceSafetySettingsPage);
