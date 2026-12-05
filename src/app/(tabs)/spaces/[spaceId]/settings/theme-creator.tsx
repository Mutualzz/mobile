import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import {
  ThemeCreatorHistoryButtons,
  ThemeCreatorScreen,
} from "@components/UserSettings/ThemeCreator/ThemeCreatorScreen";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const SpaceThemeCreatorRoute = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { space } = useRequireSpaceSettingsAccess();
  if (!space) return null;

  const themeName = app.themeCreator.values.name.trim();

  return (
    <SpaceSettingsScreen
      title={t("themeCreator.title")}
      subtitle={themeName || t("themeCreator.details.namePlaceholder")}
      headerRight={<ThemeCreatorHistoryButtons />}
    >
      <ThemeCreatorScreen />
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceThemeCreatorRoute);
