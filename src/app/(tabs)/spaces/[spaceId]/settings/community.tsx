import { SpaceCommunitySettings } from "@components/SpaceSettings/SpaceCommunitySettings";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { SettingsScroll } from "@components/UserSettings/SettingsField";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceCommunitySettingsPage = () => {
  const { t } = useTranslation("space");
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  return (
    <SpaceSettingsScreen title={t("nav.pages.communityOverview")}>
      <SettingsScroll>
        <SpaceCommunitySettings space={space} />
      </SettingsScroll>
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceCommunitySettingsPage);
