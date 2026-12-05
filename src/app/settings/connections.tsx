import { AppConnectionsSettings } from "@components/UserSettings/AppConnectionsSettings";
import { DiscordImportSettings } from "@components/UserSettings/DiscordImportSettings";
import { SettingsTabsScreen } from "@components/UserSettings/SettingsTabsScreen";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const ConnectionsSettings = () => {
  const { t } = useTranslation("settings");

  return (
    <SettingsTabsScreen
      title={t("pages.connections")}
      tabs={[
        {
          id: "accounts",
          label: t("nav.accounts"),
          render: () => <AppConnectionsSettings />,
        },
        {
          id: "discord-import",
          label: t("pages.discordImport"),
          render: () => <DiscordImportSettings />,
        },
      ]}
    />
  );
};

export default observer(ConnectionsSettings);
