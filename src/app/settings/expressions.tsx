import { SettingsScroll } from "@components/UserSettings/SettingsField";
import { SettingsTabsScreen } from "@components/UserSettings/SettingsTabsScreen";
import { UserEmojisTab } from "@components/UserSettings/UserEmojisTab";
import { UserStickersTab } from "@components/UserSettings/UserStickersTab";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const ExpressionsSettings = () => {
  const { t } = useTranslation("settings");

  return (
    <SettingsTabsScreen
      title={t("pages.expressions")}
      tabs={[
        {
          id: "emojis",
          label: t("expressions.emojis"),
          render: () => (
            <SettingsScroll>
              <UserEmojisTab />
            </SettingsScroll>
          ),
        },
        {
          id: "stickers",
          label: t("expressions.stickers"),
          render: () => (
            <SettingsScroll>
              <UserStickersTab />
            </SettingsScroll>
          ),
        },
      ]}
    />
  );
};

export default observer(ExpressionsSettings);
