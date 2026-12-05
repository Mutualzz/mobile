import {
  AppIconSettings,
  AppThemeSettings,
} from "@components/UserSettings/AppAppearanceSettings";
import { AppLayoutSettings } from "@components/UserSettings/AppLayoutSettings";
import { SettingsTabsScreen } from "@components/UserSettings/SettingsTabsScreen";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const AppearanceSettings = () => {
  const { t } = useTranslation("settings");

  return (
    <SettingsTabsScreen
      title={t("pages.appearance")}
      tabs={[
        {
          id: "theme",
          label: t("appearance.themes"),
          render: () => <AppThemeSettings />,
        },
        {
          id: "icons",
          label: t("appearance.icons"),
          render: () => <AppIconSettings />,
        },
        {
          id: "layout",
          label: t("layout.title"),
          render: () => <AppLayoutSettings />,
        },
      ]}
    />
  );
};

export default observer(AppearanceSettings);
