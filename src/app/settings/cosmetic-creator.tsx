import {
  CosmeticCreatorHistoryButtons,
  CosmeticCreatorScreen,
} from "@components/CosmeticCreator/CosmeticCreatorScreen";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const CosmeticCreatorRoute = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const cosmeticName = app.cosmeticCreator.values.name.trim();

  return (
    <SettingsScreen
      title={t("cosmeticCreator.title")}
      subtitle={cosmeticName || undefined}
      headerRight={<CosmeticCreatorHistoryButtons />}
    >
      <CosmeticCreatorScreen />
    </SettingsScreen>
  );
};

export default observer(CosmeticCreatorRoute);
