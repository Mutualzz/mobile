import {
  AppActivitySettings,
  AppBlockedUsersSettings,
  AppNsfwSettings,
  AppPrivacyGeneralSettings,
} from "@components/UserSettings/AppPrivacySettings";
import {
  SettingsScroll,
  SettingsStackSection,
} from "@components/UserSettings/SettingsField";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const PrivacySettings = () => {
  const { t } = useTranslation("settings");

  return (
    <SettingsScreen title={t("pages.privacy")} contentStyle={{ flex: 1 }}>
      <SettingsScroll>
        <SettingsStackSection title={t("privacy.title")} first>
          <AppNsfwSettings />
          <AppPrivacyGeneralSettings />
        </SettingsStackSection>
        <SettingsStackSection title={t("nav.activity")}>
          <AppActivitySettings />
        </SettingsStackSection>
        <SettingsStackSection title={t("privacy.blockedUsers")}>
          <AppBlockedUsersSettings />
        </SettingsStackSection>
      </SettingsScroll>
    </SettingsScreen>
  );
};

export default observer(PrivacySettings);
