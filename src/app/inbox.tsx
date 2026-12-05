import {
  CountBadge,
  getMentionedSpaceChannels,
  getUnreadDirectChannels,
  type InboxTab,
} from "@components/Inbox/InboxParts";
import {
  BookmarksTab,
  ForYouTab,
  MentionsTab,
  RemindersTab,
  ScheduledTab,
  UnreadsTab,
} from "@components/Inbox/InboxTabs";
import {
  markChannelsAsRead,
  MarkAsReadButton,
} from "@components/Inbox/ChannelInboxItems";
import { useMentionFilterSheet } from "@components/Inbox/MentionFilterPage";
import {
  DEFAULT_MENTION_FILTERS,
  isDefaultMentionFilters,
  readMentionFilters,
  writeMentionFilters,
  type MentionFilters,
} from "@components/Inbox/mentionFilters";
import { clearMentionCaches } from "@components/Inbox/mentionsCache";
import { IconButton } from "@components/IconButton";
import { Screen, ScreenHeader } from "@components/Screen/Screen";
import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import {
  ArrowLeftIcon,
  SlidersHorizontalIcon,
  TrayIcon,
} from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";

const InboxScreen = () => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { back } = useAppNavigation();
  const { t } = useTranslation("common");
  const { tab: requestedTab } = useLocalSearchParams<{ tab?: InboxTab }>();
  const [tab, setTab] = useState<InboxTab>(requestedTab ?? "forYou");
  const [mentionFilters, setMentionFilters] = useState<MentionFilters>(
    DEFAULT_MENTION_FILTERS,
  );
  const openMentionFilters = useMentionFilterSheet();
  const unreadDirectChannels = getUnreadDirectChannels(app);
  const mentionedSpaceChannels = getMentionedSpaceChannels(app);
  const markableChannels = [...unreadDirectChannels, ...mentionedSpaceChannels];
  const filtersChanged = !isDefaultMentionFilters(mentionFilters);

  useEffect(() => {
    let cancelled = false;
    void readMentionFilters().then((stored) => {
      if (!cancelled) setMentionFilters(stored);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const changeMentionFilters = (next: MentionFilters) => {
    setMentionFilters(next);
    void writeMentionFilters(next);
  };

  const markAllAsRead = () => {
    if (tab === "mentions") {
      clearMentionCaches(app.queryClient);
      void app.gateway.clearAllMentions();
      return;
    }
    void markChannelsAsRead(app, markableChannels);
  };

  const tabs: { key: InboxTab; label: string; count: number }[] = [
    {
      key: "forYou",
      label: t("notifications.forYou"),
      count:
        app.relationships.getIncoming().length + app.notifications.unreadCount,
    },
    {
      key: "unreads",
      label: t("notifications.unreads"),
      count: markableChannels.length,
    },
    { key: "mentions", label: t("notifications.mentions"), count: 0 },
    { key: "bookmarks", label: t("notifications.bookmarks"), count: 0 },
    {
      key: "reminders",
      label: t("notifications.reminders"),
      count: app.reminders.dueCount,
    },
    {
      key: "scheduled",
      label: t("notifications.scheduled"),
      count: app.scheduledMessages.failedCount,
    },
  ];

  return (
    <SheetHostBootstrap id="inbox" priority={1}>
      <Screen
        style={{
          flexDirection: "column",
          borderTopWidth: 0,
          borderBottomWidth: 0,
          borderLeftWidth: 0,
          borderRightWidth: 0,
        }}
      >
        <ScreenHeader
          style={{
            paddingHorizontal: 12,
            gap: 10,
            borderTopWidth: 0,
            borderBottomWidth: 0,
            borderLeftWidth: 0,
            borderRightWidth: 0,
          }}
        >
          <Pressable hitSlop={8} onPress={() => back()}>
            <ArrowLeftIcon
              size={22}
              weight="bold"
              color={theme.typography.colors.primary}
            />
          </Pressable>
          <TrayIcon
            size={22}
            weight="fill"
            color={theme.typography.colors.primary}
          />
          <Typography level="body-lg" weight="bold" style={{ flex: 1 }}>
            {t("notifications.inbox")}
          </Typography>
          {tab === "mentions" ? (
            <IconButton
              variant={filtersChanged ? "solid" : "soft"}
              color={filtersChanged ? "primary" : "neutral"}
              padding={6}
              accessibilityLabel={t("notifications.filterTitle")}
              onPress={() =>
                openMentionFilters(mentionFilters, changeMentionFilters)
              }
            >
              <SlidersHorizontalIcon size={14} weight="bold" />
            </IconButton>
          ) : null}
          {tab === "unreads" || tab === "mentions" ? (
            <MarkAsReadButton
              label={
                tab === "mentions"
                  ? t("notifications.clearAllMentions")
                  : t("notifications.markAllAsRead")
              }
              disabled={tab === "unreads" && markableChannels.length === 0}
              onPress={markAllAsRead}
            />
          ) : null}
        </ScreenHeader>

        <Box style={{ flexGrow: 0 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 8 }}
          >
            {tabs.map((entry) => {
              const isActive = tab === entry.key;
              return (
                <Pressable
                  key={entry.key}
                  onPress={() => setTab(entry.key)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    borderBottomWidth: 2,
                    borderBottomColor: isActive
                      ? theme.colors.primary
                      : "transparent",
                  }}
                >
                  <Typography
                    level="body-sm"
                    weight={isActive ? "bold" : "normal"}
                    textColor={isActive ? undefined : "muted"}
                    style={
                      isActive ? { color: theme.colors.primary } : undefined
                    }
                  >
                    {entry.label}
                  </Typography>
                  <CountBadge count={entry.count} />
                </Pressable>
              );
            })}
          </ScrollView>
        </Box>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
        >
          {tab === "forYou" && <ForYouTab onSelectTab={setTab} />}
          {tab === "unreads" && <UnreadsTab />}
          {tab === "mentions" && <MentionsTab filters={mentionFilters} />}
          {tab === "bookmarks" && <BookmarksTab />}
          {tab === "reminders" && <RemindersTab />}
          {tab === "scheduled" && <ScheduledTab />}
        </ScrollView>
      </Screen>
    </SheetHostBootstrap>
  );
};

export default observer(InboxScreen);
