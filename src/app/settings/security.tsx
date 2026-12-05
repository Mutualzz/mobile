import { ActiveSessionsSettings } from "@components/UserSettings/ActiveSessionsSettings";
import { useAccountSheets } from "@components/UserSettings/AccountPages";
import {
  SettingsActionRow,
  SettingsScroll,
  SettingsSection,
  SettingsStackSection,
} from "@components/UserSettings/SettingsField";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SecuritySettings = () => {
  const { t } = useTranslation("settings");
  const { openChangePassword } = useAccountSheets();

  return (
    <SettingsScreen title={t("nav.security")} contentStyle={{ flex: 1 }}>
      <SettingsScroll>
        <SettingsStackSection title={t("account.password")} first>
          <SettingsSection>
            <SettingsActionRow
              title={t("account.password")}
              actionLabel={t("account.changePassword")}
              onPress={openChangePassword}
            />
          </SettingsSection>
        </SettingsStackSection>
        <SettingsStackSection
          title={t("pages.sessions")}
          description={t("account.activeSessionsDescription")}
        >
          <SettingsSection>
            <ActiveSessionsSettings />
          </SettingsSection>
        </SettingsStackSection>
      </SettingsScroll>
    </SettingsScreen>
  );
};

export default observer(SecuritySettings);
