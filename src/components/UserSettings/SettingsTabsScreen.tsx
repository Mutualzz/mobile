import {
  SettingsTabs,
  type SettingsTabOption,
} from "@components/UserSettings/SettingsField";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { Box } from "@mutualzz/ui-native";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState, type ReactNode } from "react";

export interface SettingsScreenTab extends SettingsTabOption {
  render: () => ReactNode;
}

export const SettingsTabsScreen = observer(
  ({ title, tabs }: { title: string; tabs: SettingsScreenTab[] }) => {
    const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
    const [activeId, setActiveId] = useState(
      () => tabs.find((tab) => tab.id === tabParam)?.id ?? tabs[0]?.id ?? "",
    );
    const activeTab = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

    return (
      <SettingsScreen
        title={title}
        section={activeTab?.label}
        contentStyle={{ flex: 1 }}
      >
        <SettingsTabs tabs={tabs} value={activeId} onChange={setActiveId} />
        <Box style={{ flex: 1, minWidth: 0 }}>{activeTab?.render()}</Box>
      </SettingsScreen>
    );
  },
);
