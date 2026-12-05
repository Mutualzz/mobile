import { BrandLoader } from "@components/BrandLoader";
import { Button } from "@components/Button";
import { DMChannelList } from "@components/DMChannel/DMChannelList";
import { useQuickSwitcher } from "@components/QuickSwitcher/QuickSwitcherScreen";
import { Screen } from "@components/Screen/Screen";
import { useChatPanelFocusTarget } from "@contexts/ChatPanels.context";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useKeyboardChromeInset } from "@hooks/useKeyboardChromeInset";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useMePathname } from "@hooks/useMePathname";
import { observer } from "mobx-react-lite";
import { MagnifyingGlassIcon, UsersIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Keyboard, StyleSheet } from "react-native";

export const MeDrawerContent = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const pathname = useMePathname();
  const tabBarInset = useKeyboardChromeInset();
  const panelFocusTarget = useChatPanelFocusTarget();
  const openQuickSwitcher = useQuickSwitcher();
  const friendsMode = pathname === "/@me/friends";

  if (!app.isReady) {
    return (
      <Screen>
        <Box style={styles.loading}>
          <BrandLoader size={72} />
        </Box>
      </Screen>
    );
  }

  const openFriends = () => {
    Keyboard.dismiss();
    app.setChatPanel("@me", "chat");
    if (!friendsMode) navigate("/@me/friends");
  };

  return (
    <Screen
      surfaceRole={theme.backgroundImageUrl ? "chrome" : undefined}
      elevation={theme.backgroundImageUrl ? 0 : undefined}
      style={styles.screen}
    >
      <Box style={{ flex: 1, paddingBottom: tabBarInset }}>
        <Box style={styles.nav}>
          <Button
            ref={panelFocusTarget}
            fullWidth
            size="sm"
            variant="soft"
            color="neutral"
            shape={8}
            padding={6}
            horizontalAlign="left"
            startDecorator={<MagnifyingGlassIcon weight="bold" />}
            onPress={openQuickSwitcher}
          >
            <Typography level="body-xs" textColor="muted" truncate="single">
              {tCommon("quickSwitcher.findOrStart")}
            </Typography>
          </Button>
          <Button
            fullWidth
            horizontalAlign="left"
            variant={friendsMode ? "soft" : "plain"}
            accessibilityState={{ selected: friendsMode }}
            startDecorator={<UsersIcon weight="fill" />}
            onPress={openFriends}
          >
            {t("friends.title")}
          </Button>
        </Box>
        <DMChannelList />
      </Box>
    </Screen>
  );
});

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  screen: {
    flexDirection: "column",
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  nav: {
    padding: 14,
    gap: 10,
  },
});
