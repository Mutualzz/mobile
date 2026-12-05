import { Button } from "@components/Button";
import { ChatHeader } from "@components/Chat/ChatHeader";
import { AddFriendTab } from "@components/Friends/AddFriendTab";
import { FriendsHub, type FriendsTab } from "@components/Friends/FriendsHub";
import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { useAppStore } from "@hooks/useStores";
import { useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { PersonIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";

type FriendsScreenTab = FriendsTab | "add-friend";

export const FriendsScreen = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const [tab, setTab] = useState<FriendsScreenTab>("online");
  const hasPending = app.relationships.pending.length > 0;
  const hasWallpaper = Boolean(theme.backgroundImageUrl);

  useEffect(() => {
    if (tab === "pending" && !hasPending) setTab("online");
  }, [hasPending, tab]);

  const tabButton = (value: FriendsTab, label: string) => (
    <Button
      size="sm"
      variant={tab === value ? "soft" : "plain"}
      accessibilityState={{ selected: tab === value }}
      onPress={() => setTab(value)}
    >
      {label}
    </Button>
  );

  return (
    <Screen
      surfaceRole={hasWallpaper ? "content" : undefined}
      elevation={hasWallpaper ? 0 : undefined}
      style={styles.screen}
    >
      <ChatHeader
        title={t("friends.title")}
        icon={
          <PersonIcon
            size={24}
            weight="fill"
            color={theme.typography.colors.primary}
          />
        }
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsScroll}
        contentContainerStyle={styles.tabs}
      >
        {tabButton("online", t("friends.tabs.online"))}
        {tabButton("all", t("friends.tabs.all"))}
        {hasPending ? tabButton("pending", t("friends.tabs.pending")) : null}
        <Button
          size="sm"
          color="primary"
          variant={tab === "add-friend" ? "soft" : "solid"}
          accessibilityState={{ selected: tab === "add-friend" }}
          onPress={() => setTab("add-friend")}
        >
          {t("friends.tabs.addFriend")}
        </Button>
      </ScrollView>
      <Paper
        style={styles.content}
        elevation={app.settings?.preferEmbossed ? 3 : 0}
      >
        {tab === "add-friend" ? <AddFriendTab /> : <FriendsHub tab={tab} />}
      </Paper>
    </Screen>
  );
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    flexDirection: "column",
    borderWidth: 0,
  },
  tabsScroll: {
    flexGrow: 0,
  },
  tabs: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  content: {
    flex: 1,
    padding: 12,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
});
