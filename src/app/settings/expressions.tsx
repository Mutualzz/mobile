import { ExpressionsSettingsList } from "@components/Expressions/ExpressionsSettingsList";
import { SettingsScroll } from "@components/UserSettings/SettingsField";
import { SettingsTabsScreen } from "@components/UserSettings/SettingsTabsScreen";
import { ExpressionType } from "@mutualzz/types";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const TABS = [
  { id: "emojis", type: ExpressionType.Emoji },
  { id: "stickers", type: ExpressionType.Sticker },
  { id: "sounds", type: ExpressionType.Sound },
] as const;

const ExpressionsSettings = () => {
  const { t } = useTranslation("settings");

  return (
    <SettingsTabsScreen
      title={t("pages.expressions")}
      tabs={TABS.map((tab) => ({
        id: tab.id,
        label: t(`expressions.${tab.id}`),
        render: () => (
          <SettingsScroll>
            <ExpressionsSettingsList type={tab.type} />
          </SettingsScroll>
        ),
      }))}
    />
  );
};

export default observer(ExpressionsSettings);
