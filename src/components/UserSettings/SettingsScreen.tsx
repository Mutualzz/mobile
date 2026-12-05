import { Screen } from "@components/Screen/Screen";
import { SettingsHeader } from "@components/UserSettings/SettingsHeader";
import { SettingsDraftsProvider } from "@contexts/SettingsDrafts.context";
import { Box } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren, ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

type Props = PropsWithChildren<{
  title: string;
  section?: string;
  subtitle?: string;
  contentStyle?: StyleProp<ViewStyle>;
  onBack?: () => void;
  headerRight?: ReactNode;
  safeTop?: boolean;
}>;

export const SettingsScreen = observer(
  ({
    title,
    section,
    subtitle,
    contentStyle,
    onBack,
    headerRight,
    safeTop,
    children,
  }: Props) => {
    return (
      <Screen
        safeTop={safeTop}
        style={{
          flexDirection: "column",
          minWidth: 0,
          borderBottomWidth: 0,
          borderTopWidth: 0,
          borderLeftWidth: 0,
          borderRightWidth: 0,
        }}
      >
        <SettingsHeader
          title={title}
          section={section}
          subtitle={subtitle}
          showBack
          onBack={onBack}
          headerRight={headerRight}
        />
        <SettingsDraftsProvider>
          <Box style={[{ flex: 1, minWidth: 0 }, contentStyle]}>{children}</Box>
        </SettingsDraftsProvider>
      </Screen>
    );
  },
);
