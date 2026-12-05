import { Screen } from "@components/Screen/Screen";
import { SpaceSettingsHeader } from "@components/SpaceSettings/SpaceSettingsHeader";
import { SettingsDraftsProvider } from "@contexts/SettingsDrafts.context";
import { Box } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren, ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}>;

export const SpaceSettingsScreen = observer(
  ({ title, subtitle, contentStyle, headerRight, children }: Props) => {
    return (
      <Screen style={{ flexDirection: "column", minWidth: 0 }}>
        <SpaceSettingsHeader
          title={title}
          subtitle={subtitle}
          headerRight={headerRight}
          showBack
        />
        <SettingsDraftsProvider>
          <Box style={[{ flex: 1, minWidth: 0 }, contentStyle]}>{children}</Box>
        </SettingsDraftsProvider>
      </Screen>
    );
  },
);
