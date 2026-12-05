import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { useQuickSwitcher } from "@components/QuickSwitcher/QuickSwitcherScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { formatColor } from "@mutualzz/ui-core";
import { Box, useTheme } from "@mutualzz/ui-native";
import type { Href } from "expo-router";
import { usePathname } from "expo-router";
import { observer } from "mobx-react-lite";
import {
  BookmarkSimpleIcon,
  MagnifyingGlassIcon,
  ScribbleIcon,
  UsersIcon,
  type IconProps,
} from "phosphor-react-native";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";

interface FeedTab {
  labelKey:
    | "feed.sidebar.explore"
    | "feed.sidebar.friends"
    | "feed.sidebar.saves";
  href: Href;
  path: string;
  icon: ComponentType<IconProps>;
}

const TABS: FeedTab[] = [
  {
    labelKey: "feed.sidebar.explore",
    href: "/(tabs)/feed",
    path: "/feed",
    icon: ScribbleIcon,
  },
  {
    labelKey: "feed.sidebar.friends",
    href: "/(tabs)/feed/friends",
    path: "/feed/friends",
    icon: UsersIcon,
  },
  {
    labelKey: "feed.sidebar.saves",
    href: "/(tabs)/feed/saved",
    path: "/feed/saved",
    icon: BookmarkSimpleIcon,
  },
];

export const FeedHeader = observer(() => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const pathname = usePathname();
  const openQuickSwitcher = useQuickSwitcher();

  const isActive = (path: string) =>
    path === "/feed"
      ? pathname === "/feed" || pathname === "/feed/"
      : pathname === path || pathname.endsWith(path);

  return (
    <Box
      style={[
        styles.header,
        {
          borderBottomColor: formatColor(theme.typography.colors.muted, {
            alpha: 19,
            format: "hexa",
          }),
        },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabs}
        contentContainerStyle={styles.tabsContent}
      >
        {TABS.map((tab) => {
          const active = isActive(tab.path);
          const Icon = tab.icon;

          return (
            <Button
              key={tab.labelKey}
              size="sm"
              variant={active ? "soft" : "plain"}
              accessibilityState={{ selected: active }}
              startDecorator={<Icon weight="fill" />}
              onPress={() => navigate(tab.href)}
            >
              {t(tab.labelKey)}
            </Button>
          );
        })}
      </ScrollView>
      <IconButton
        padding={6}
        accessibilityLabel={tCommon("quickSwitcher.findOrStart")}
        onPress={openQuickSwitcher}
      >
        <MagnifyingGlassIcon size={20} weight="bold" />
      </IconButton>
    </Box>
  );
});

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  tabs: {
    flex: 1,
  },
  tabsContent: {
    gap: 4,
  },
});
