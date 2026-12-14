import { SpacePartnerSection } from "@components/SpaceSettings/SpacePartnerSection";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { SettingsScroll } from "@components/UserSettings/SettingsField";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { useAppStore } from "@hooks/useStores";
import { spacePageTitleKeys } from "@mutualzz/i18n";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpacePartnerSettingsPage = () => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { space } = useRequireSpaceSettingsAccess();
  if (!space || space.ownerId !== app.account?.id) return null;

  return (
    <SpaceSettingsScreen title={t(spacePageTitleKeys.partner)}>
      <SettingsScroll>
        <SpacePartnerSection space={space} />
      </SettingsScroll>
    </SpaceSettingsScreen>
  );
};

export default observer(SpacePartnerSettingsPage);
