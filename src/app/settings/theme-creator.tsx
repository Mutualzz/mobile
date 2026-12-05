import {
  ThemeCreatorHistoryButtons,
  ThemeCreatorScreen,
} from "@components/UserSettings/ThemeCreator/ThemeCreatorScreen";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const ThemeCreatorRoute = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const themeName = app.themeCreator.values.name.trim();

  return (
    <SettingsScreen
      title={t("themeCreator.title")}
      subtitle={themeName || t("themeCreator.details.namePlaceholder")}
      headerRight={<ThemeCreatorHistoryButtons />}
    >
      <ThemeCreatorScreen />
    </SettingsScreen>
  );
};

export default observer(ThemeCreatorRoute);
