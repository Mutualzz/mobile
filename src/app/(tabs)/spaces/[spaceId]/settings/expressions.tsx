import { ExpressionsSettingsList } from "@components/Expressions/ExpressionsSettingsList";
import { SpaceSettingsScreen } from "@components/SpaceSettings/SpaceSettingsScreen";
import { useRequireSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { spacePageTitleKeys } from "@mutualzz/i18n";
import { ExpressionType } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { Pressable, ScrollView } from "react-native";
import { useTranslation } from "react-i18next";

type Tab = "emojis" | "stickers" | "sounds";

const tabs: Tab[] = ["emojis", "stickers", "sounds"];

const TAB_TYPES: Record<Tab, ExpressionType> = {
  emojis: ExpressionType.Emoji,
  stickers: ExpressionType.Sticker,
  sounds: ExpressionType.Sound,
};

const SpaceExpressionsSettingsPage = () => {
  const { t } = useTranslation("space");
  const { t: tSettings } = useTranslation("settings");
  const { theme } = useTheme();
  const { space } = useRequireSpaceSettingsAccess();
  const [currentTab, setCurrentTab] = useState<Tab>("emojis");

  if (!space) return null;

  return (
    <SpaceSettingsScreen
      title={t(spacePageTitleKeys.expressions)}
      contentStyle={{ flex: 1 }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 32,
          gap: 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Box style={{ flexDirection: "row", gap: 16 }}>
          {tabs.map((tab) => {
            const selected = currentTab === tab;

            return (
              <Pressable
                key={tab}
                onPress={() => setCurrentTab(tab)}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 4,
                  borderBottomWidth: selected ? 2 : 0,
                  borderBottomColor: selected
                    ? theme.typography.colors.accent
                    : "transparent",
                }}
              >
                <Typography
                  level="body-sm"
                  weight={selected ? 700 : 400}
                  textColor={selected ? undefined : "muted"}
                >
                  {tSettings(`expressions.${tab}`)}
                </Typography>
              </Pressable>
            );
          })}
        </Box>

        <ExpressionsSettingsList
          key={currentTab}
          type={TAB_TYPES[currentTab]}
          space={space}
        />
      </ScrollView>
    </SpaceSettingsScreen>
  );
};

export default observer(SpaceExpressionsSettingsPage);
