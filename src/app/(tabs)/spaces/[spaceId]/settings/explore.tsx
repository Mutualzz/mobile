import { SpaceDiscoverySection } from "@components/SpaceSettings/SpaceDiscoverySection";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { SettingsScroll } from "@components/UserSettings/SettingsField";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { useAppStore } from "@hooks/useStores";
import { spacePageTitleKeys } from "@mutualzz/i18n";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceDiscoverySettingsPage = () => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { space } = useRequireSpaceSettingsAccess();
  if (!space || space.ownerId !== app.account?.id) return null;

  return (
    <SpaceSettingsScreen title={t(spacePageTitleKeys.explore)}>
      <SettingsScroll>
        <SpaceDiscoverySection space={space} />
      </SettingsScroll>
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceDiscoverySettingsPage);
