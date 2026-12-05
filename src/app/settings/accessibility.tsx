import { AppAccessibilitySettings } from "@components/UserSettings/AppAccessibilitySettings";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const AccessibilitySettings = () => {
  const { t } = useTranslation("settings");

  return (
    <SettingsScreen
      title={t("nav.accessibilityAndLanguage")}
      contentStyle={{ flex: 1 }}
    >
      <AppAccessibilitySettings />
    </SettingsScreen>
  );
};

export default observer(AccessibilitySettings);
