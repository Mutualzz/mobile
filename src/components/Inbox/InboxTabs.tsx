import type { Href } from "expo-router";
import { FriendRow } from "@components/Friends/FriendRow";
import { IconButton } from "@components/IconButton";
import { PinnedMessageCard } from "@components/Channel/PinnedMessageCard";
import { ScheduledPostCard } from "@components/Feed/ScheduledPostCard";
import {
  InboxListSkeleton,
  NotificationListSkeleton,
} from "@components/Skeletons";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import {
  MESSAGE_SCHEDULE_PRESETS,
  resolveMessageSchedulePreset,
} from "@mutualzz/client";
import { schedulePresetLabel, usePickTimePage } from "./PickTimePage";
import { useEditScheduledSheet } from "./EditScheduledPage";
import type { MentionFilters } from "./mentionFilters";
import { mentionsQueryKey, removeMentionFromCaches } from "./mentionsCache";
import type { APINotification } from "@mutualzz/types";
import { MAX_BOOKMARKS, MAX_REMINDERS } from "@mutualzz/validators";
import dayjs from "dayjs";
import { Box, Button, Typography, useTheme } from "@mutualzz/ui-native";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import {
  AlarmIcon,
  AtIcon,
  BellIcon,
  CalendarStarIcon,
  BookmarkSimpleIcon,
  CheckIcon,
  PaperPlaneTiltIcon,
  CompassIcon,
  PlanetIcon,
  ShieldWarningIcon,
  SparkleIcon,
  TextAaIcon,
  TrayIcon,
  WarningCircleIcon,
  XIcon,
} from "phosphor-react-native";
import { type ReactNode, useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import {
  ChannelAvatar,
  channelCardTitle,
  channelLocationLabel,
  formatInboxTime,
  formatScheduleTime,
  getMentionedSpaceChannels,
  getUnreadDirectChannels,
  InboxCard,
  InboxEmptyState,
  type InboxTab,
  useOpenChannel,
} from "./InboxParts";
import {
  spaceNotificationText,
  childSafetyAlertText,
  safetyNotificationText,
  cosmeticRemovedText,
  themeFontRemovedText,
  spaceEventStartedText,
} from "./spaceNotificationText";
import { useSpaceEventsSheet } from "@components/SpaceEvents/SpaceEventsPage";
import { MentionedChannelItem, UnreadDMChannelItem } from "./ChannelInboxItems";

const useIconColor = () => useTheme().theme.colors.primary;

const BoldText = <Typography weight="bold" level="body-sm" />;

const SectionLabel = ({ children }: { children: string }) => (
  <Typography
    level="body-xs"
    textColor="muted"
    weight="bold"
    style={{ textTransform: "uppercase", letterSpacing: 0.4 }}
  >
    {children}
  </Typography>
);

const IconBubble = ({ children }: { children: ReactNode }) => {
  const { theme } = useTheme();
  return (
    <Box
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.colors.surface,
      }}
    >
      {children}
    </Box>
  );
};

const UnreadDot = () => {
  const { theme } = useTheme();
  return (
    <Box
      style={{
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: theme.colors.primary,
      }}
    />
  );
};

const NotificationEntry = observer(
  ({
    notification,
    isNew,
    onSelectTab,
  }: {
    notification: APINotification;
    isNew: boolean;
    onSelectTab: (tab: InboxTab) => void;
  }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const iconColor = useIconColor();
    const { t, i18n } = useTranslation("common");
    const openChannel = useOpenChannel();
    const { navigate } = useAppNavigation();
    const openEvents = useSpaceEventsSheet();

    const location = notification.channelId
      ? channelLocationLabel(app.channels.get(notification.channelId), t)
      : "";
    const actor = notification.actorId
      ? app.users.get(notification.actorId)
      : undefined;

    const content = ((): {
      leading: ReactNode;
      text: string;
      onPress?: () => void;
    } | null => {
      const openTarget = () =>
        notification.channelId &&
        openChannel(
          notification.channelId,
          notification.messageId ?? undefined,
        );

      switch (notification.type) {
        case "friend_accepted":
          if (!actor) return null;
          return {
            leading: <UserAvatar user={actor} size="md" />,
            text: t("notifications.acceptedFriend", {
              name: actor.displayName,
            }),
          };
        case "reminder":
          return {
            leading: (
              <IconBubble>
                <AlarmIcon size={18} weight="fill" color={iconColor} />
              </IconBubble>
            ),
            text: t("notifications.reminderEntry", { location }),
            onPress: openTarget,
          };
        case "scheduled_sent":
          return {
            leading: (
              <IconBubble>
                <PaperPlaneTiltIcon size={18} weight="fill" color={iconColor} />
              </IconBubble>
            ),
            text: t("notifications.scheduledSentEntry", { location }),
            onPress: openTarget,
          };
        case "scheduled_failed":
          return {
            leading: (
              <IconBubble>
                <WarningCircleIcon size={18} weight="fill" color={iconColor} />
              </IconBubble>
            ),
            text: t("notifications.scheduledFailedEntry", {
              location,
              reason: notification.data.reason ?? "",
            }),
            onPress: () => onSelectTab("scheduled"),
          };
        case "space_flag_granted":
        case "space_flag_revoked":
        case "space_vanity_changed":
        case "space_partner_rejected":
        case "space_discovery_approved":
        case "space_discovery_rejected":
        case "space_discovery_delisted": {
          const spaceId = notification.data.spaceId;
          return {
            leading: (
              <IconBubble>
                <PlanetIcon size={18} weight="fill" color={iconColor} />
              </IconBubble>
            ),
            text: spaceNotificationText(notification, i18n.t),
            onPress:
              spaceId && app.spaces.get(spaceId)
                ? () => {
                    app.setSpacesDrawerOpen(true);
                    navigate(`/spaces/${spaceId}`);
                  }
                : undefined,
          };
        }
        case "space_event_started": {
          const { spaceId, eventId } = notification.data;
          const space = spaceId ? app.spaces.get(spaceId) : undefined;
          return {
            leading: (
              <IconBubble>
                <CalendarStarIcon size={18} weight="fill" color={iconColor} />
              </IconBubble>
            ),
            text: spaceEventStartedText(notification, i18n.t),
            onPress: space
              ? () => {
                  app.setSpacesDrawerOpen(true);
                  navigate(`/spaces/${space.id}`);
                  openEvents(space, eventId);
                }
              : undefined,
          };
        }
        case "space_discovery_application":
          return {
            leading: (
              <IconBubble>
                <CompassIcon size={18} weight="fill" color={iconColor} />
              </IconBubble>
            ),
            text: spaceNotificationText(notification, i18n.t),
            onPress: () => navigate("/staff/discovery"),
          };
        case "theme_font_removed":
          return {
            leading: (
              <IconBubble>
                <TextAaIcon size={18} weight="bold" color={iconColor} />
              </IconBubble>
            ),
            text: themeFontRemovedText(notification, i18n.t),
          };
        case "cosmetic_removed":
          return {
            leading: (
              <IconBubble>
                <SparkleIcon size={18} weight="bold" color={iconColor} />
              </IconBubble>
            ),
            text: cosmeticRemovedText(notification, i18n.t),
          };
        case "child_safety_alert": {
          const { incidentId, kind, spaceId, userId } = notification.data;
          const alertPath =
            kind === "link_signal"
              ? spaceId
                ? `/staff/spaces/${spaceId}`
                : userId
                  ? `/staff/users/${userId}`
                  : "/staff"
              : incidentId
                ? `/staff/child-safety/${incidentId}`
                : "/staff/child-safety";
          return {
            leading: (
              <IconBubble>
                <ShieldWarningIcon size={18} weight="fill" color={iconColor} />
              </IconBubble>
            ),
            text: childSafetyAlertText(notification, i18n.t),
            onPress: () => navigate(alertPath as Href),
          };
        }
        case "safety_media_removed":
        case "safety_post_marked_nsfw":
        case "safety_media_review":
        case "safety_media_cleared":
        case "safety_staff_alert":
          return {
            leading: (
              <IconBubble>
                <ShieldWarningIcon size={18} weight="fill" color={iconColor} />
              </IconBubble>
            ),
            text: safetyNotificationText(notification, i18n.t),
            onPress:
              notification.type === "safety_staff_alert"
                ? () => navigate("/staff/safety-review" as Href)
                : openTarget,
          };
      }
    })();

    if (!content) return null;

    return (
      <Pressable
        onPress={content.onPress}
        disabled={!content.onPress}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingVertical: 10,
        }}
      >
        {content.leading}
        <Typography level="body-sm" style={{ flex: 1 }}>
          {content.text}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {formatInboxTime(notification.createdAt)}
        </Typography>
        {isNew && (
          <Box
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: theme.colors.primary,
            }}
          />
        )}
        <IconButton
          variant="plain"
          padding={4}
          onPress={() => app.notifications.dismiss(notification.id)}
          accessibilityLabel={t("notifications.dismiss")}
        >
          <XIcon size={14} />
        </IconButton>
      </Pressable>
    );
  },
);

export const ForYouTab = observer(
  ({ onSelectTab }: { onSelectTab: (tab: InboxTab) => void }) => {
    const app = useAppStore();
    const { t } = useTranslation("common");
    const iconColor = useIconColor();
    const [newIds] = useState(
      () =>
        new Set(
          app.notifications.all
            .filter((notification) => !notification.readAt)
            .map((notification) => notification.id),
        ),
    );

    useEffect(() => {
      if (app.isGatewayReady && !app.notifications.loaded)
        void app.notifications.load();
    }, [app.isGatewayReady, app.notifications, app.notifications.loaded]);

    useEffect(() => {
      app.notifications.markAllRead();
    }, [app.notifications, app.notifications.unreadCount]);

    const incoming = app.relationships.getIncoming();
    const notifications = app.notifications.all;
    for (const notification of notifications)
      if (!notification.readAt) newIds.add(notification.id);

    if (!app.notifications.loaded && incoming.length === 0)
      return <NotificationListSkeleton label={t("notifications.loading")} />;

    if (incoming.length === 0 && notifications.length === 0)
      return (
        <InboxEmptyState
          icon={<BellIcon size={40} weight="duotone" color={iconColor} />}
          title={t("notifications.emptyForYouTitle")}
          description={t("notifications.emptyForYouDescription")}
        />
      );

    const startOfToday = dayjs().startOf("day").valueOf();
    const todayNotifications = notifications.filter(
      (notification) =>
        new Date(notification.createdAt).getTime() >= startOfToday,
    );
    const earlierNotifications = notifications.filter(
      (notification) =>
        new Date(notification.createdAt).getTime() < startOfToday,
    );

    const renderNotification = (notification: APINotification) => (
      <NotificationEntry
        key={notification.id}
        notification={notification}
        isNew={newIds.has(notification.id)}
        onSelectTab={onSelectTab}
      />
    );

    return (
      <Box style={{ gap: 16 }}>
        {incoming.length > 0 && (
          <Box style={{ gap: 4 }}>
            <SectionLabel>{t("notifications.friendRequests")}</SectionLabel>
            {incoming.map((relationship) => (
              <FriendRow key={relationship.id} relationship={relationship} />
            ))}
          </Box>
        )}
        {todayNotifications.length > 0 && (
          <Box style={{ gap: 2 }}>
            <SectionLabel>{t("notifications.today")}</SectionLabel>
            {todayNotifications.map(renderNotification)}
          </Box>
        )}
        {earlierNotifications.length > 0 && (
          <Box style={{ gap: 2 }}>
            <SectionLabel>{t("notifications.earlier")}</SectionLabel>
            {earlierNotifications.map(renderNotification)}
          </Box>
        )}
        {app.notifications.hasMore && (
          <Button
            size="sm"
            variant="plain"
            disabled={app.notifications.loading}
            onPress={() => void app.notifications.loadMore()}
          >
            {t("notifications.loadMore")}
          </Button>
        )}
      </Box>
    );
  },
);

export const UnreadsTab = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("common");
  const iconColor = useIconColor();
  const unreadDirectChannels = getUnreadDirectChannels(app);
  const mentionedSpaceChannels = getMentionedSpaceChannels(app);

  if (unreadDirectChannels.length + mentionedSpaceChannels.length === 0)
    return (
      <InboxEmptyState
        icon={<TrayIcon size={40} weight="duotone" color={iconColor} />}
        title={t("notifications.emptyUnreadsTitle")}
        description={t("notifications.emptyUnreadsDescription")}
      />
    );

  return (
    <Box style={{ gap: 10 }}>
      {unreadDirectChannels.map((channel) => (
        <UnreadDMChannelItem key={channel.id} channel={channel} />
      ))}
      {mentionedSpaceChannels.map((channel) => (
        <MentionedChannelItem key={channel.id} channel={channel} />
      ))}
    </Box>
  );
});

export const MentionsTab = observer(
  ({ filters }: { filters: MentionFilters }) => {
    const app = useAppStore();
    const { t } = useTranslation("common");
    const iconColor = useIconColor();
    const openChannel = useOpenChannel();

    const { includeEveryone, includeRoles } = filters;
    const activeSpace = app.spaces.active;
    const spaceId =
      !filters.allSpaces && activeSpace ? activeSpace.id : undefined;
    const queryKey = mentionsQueryKey(includeEveryone, includeRoles, spaceId);

    const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } =
      useInfiniteQuery({
        queryKey,
        queryFn: ({ pageParam }) =>
          app.gateway.listMentions({
            before: pageParam,
            includeEveryone,
            includeRoles,
            spaceId,
          }),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) =>
          lastPage.hasMore ? (lastPage.nextBefore ?? undefined) : undefined,
        staleTime: Infinity,
      });

    const messages = data?.pages.flatMap((page) => page.messages) ?? [];

    const dismiss = (messageId: string) => {
      removeMentionFromCaches(app.queryClient, messageId);
      void app.gateway.dismissMention(messageId);
    };

    return (
      <Box style={{ gap: 10 }}>
        {isLoading && <InboxListSkeleton label={t("notifications.loading")} />}

        {!isLoading && messages.length === 0 && (
          <InboxEmptyState
            icon={<AtIcon size={40} weight="duotone" color={iconColor} />}
            title={t("notifications.emptyMentionsTitle")}
            description={t("notifications.emptyMentionsDescription")}
          />
        )}

        {messages.map((message) => {
          const channel = app.channels.get(message.channelId);
          return (
            <InboxCard
              key={message.id}
              icon={<ChannelAvatar channel={channel} />}
              title={channelCardTitle(channel, t)}
              subtitle={channel?.space?.name}
              actions={
                <>
                  {!(
                    app.readStates
                      .get(message.channelId)
                      ?.isReadUpTo(message.id) ?? false
                  ) && <UnreadDot />}
                  <IconButton
                    variant="soft"
                    padding={6}
                    onPress={() => dismiss(message.id)}
                    accessibilityLabel={t("notifications.removeMention")}
                  >
                    <CheckIcon size={14} weight="bold" />
                  </IconButton>
                </>
              }
            >
              <PinnedMessageCard
                message={message}
                space={channel?.space}
                onJump={() => openChannel(message.channelId, message.id)}
              />
            </InboxCard>
          );
        })}

        {hasNextPage && (
          <Button
            size="sm"
            variant="plain"
            disabled={isFetchingNextPage}
            onPress={() => void fetchNextPage()}
          >
            {t("notifications.loadMore")}
          </Button>
        )}
      </Box>
    );
  },
);

export const BookmarksTab = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("common");
  const iconColor = useIconColor();
  const openChannel = useOpenChannel();

  const { data = [], isLoading } = useQuery({
    queryKey: ["bookmarks"],
    queryFn: () => app.gateway.listBookmarks(),
    staleTime: 30_000,
    enabled: app.bookmarks.size > 0,
  });

  if (app.bookmarks.size === 0)
    return (
      <InboxEmptyState
        icon={
          <BookmarkSimpleIcon size={40} weight="duotone" color={iconColor} />
        }
        title={t("notifications.emptyBookmarksTitle")}
        description={
          <Trans
            t={t}
            i18nKey="notifications.emptyBookmarksDescription"
            components={{ bold: BoldText }}
          />
        }
      />
    );

  if (isLoading)
    return <InboxListSkeleton label={t("notifications.loading")} />;

  const bookmarks = data.filter((bookmark) =>
    app.bookmarks.has(bookmark.messageId),
  );

  return (
    <Box style={{ gap: 10 }}>
      <Typography level="label-xs" textColor="muted">
        {t("notifications.bookmarkCount", {
          count: app.bookmarks.size,
          max: MAX_BOOKMARKS,
        })}
      </Typography>
      {bookmarks.map((bookmark) => {
        const channel = app.channels.get(bookmark.channelId);
        return (
          <InboxCard
            key={bookmark.messageId}
            icon={<ChannelAvatar channel={channel} />}
            title={channelCardTitle(channel, t)}
            subtitle={channel?.space?.name}
            actions={
              <IconButton
                variant="soft"
                padding={6}
                onPress={() => void app.bookmarks.toggle(bookmark.messageId)}
                accessibilityLabel={t("notifications.removeBookmark")}
              >
                <XIcon size={14} weight="bold" />
              </IconButton>
            }
          >
            <PinnedMessageCard
              message={bookmark.message}
              space={channel?.space}
              onJump={() => openChannel(bookmark.channelId, bookmark.messageId)}
            />
          </InboxCard>
        );
      })}
    </Box>
  );
});

export const RemindersTab = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("common");
  const iconColor = useIconColor();
  const openChannel = useOpenChannel();

  const { data = [], isLoading } = useQuery({
    queryKey: ["reminders"],
    queryFn: () => app.gateway.listReminders(),
    staleTime: 30_000,
    enabled: app.reminders.size > 0,
  });

  if (app.reminders.size === 0)
    return (
      <InboxEmptyState
        icon={<AlarmIcon size={40} weight="duotone" color={iconColor} />}
        title={t("notifications.emptyRemindersTitle")}
        description={
          <Trans
            t={t}
            i18nKey="notifications.emptyRemindersDescription"
            components={{ bold: BoldText }}
          />
        }
      />
    );

  if (isLoading)
    return <InboxListSkeleton label={t("notifications.loading")} />;

  const messagesById = new Map(
    data.map((reminder) => [reminder.messageId, reminder.message]),
  );

  return (
    <Box style={{ gap: 10 }}>
      <Typography level="label-xs" textColor="muted">
        {t("notifications.reminderCount", {
          count: app.reminders.size,
          max: MAX_REMINDERS,
        })}
      </Typography>
      {app.reminders.all
        .filter((reminder) => messagesById.has(reminder.messageId))
        .map((reminder) => {
          const channel = app.channels.get(reminder.channelId);
          return (
            <InboxCard
              key={reminder.messageId}
              icon={<ChannelAvatar channel={channel} />}
              title={channelCardTitle(channel, t)}
              subtitle={
                reminder.firedAt
                  ? t("notifications.reminderDueNow")
                  : t("notifications.reminderAt", {
                      time: formatScheduleTime(reminder.remindAt),
                    })
              }
              actions={
                <IconButton
                  variant="soft"
                  padding={6}
                  onPress={() =>
                    void app.reminders.complete(reminder.messageId)
                  }
                  accessibilityLabel={t("notifications.markReminderDone")}
                >
                  <CheckIcon size={14} weight="bold" />
                </IconButton>
              }
            >
              <PinnedMessageCard
                message={messagesById.get(reminder.messageId)!}
                space={channel?.space}
                onJump={() =>
                  openChannel(reminder.channelId, reminder.messageId)
                }
              />
            </InboxCard>
          );
        })}
    </Box>
  );
});

export const ScheduledTab = observer(() => {
  const app = useAppStore();
  const { isLoading: postsLoading } = useQuery({
    queryKey: ["posts", "scheduled"],
    queryFn: () => app.posts.getScheduledFeed(),
    staleTime: 30_000,
  });
  const { t } = useTranslation("common");
  const { t: tChat } = useTranslation("chat");
  const iconColor = useIconColor();
  const scheduledMessages = app.scheduledMessages.all;
  const openEditScheduled = useEditScheduledSheet();
  const openPickTime = usePickTimePage();

  const openReschedule = (id: string) => {
    const current = app.scheduledMessages.get(id);
    if (!current) return;
    openPickTime({
      key: `reschedule-${id}`,
      title: tChat("scheduledMessages.rescheduleTitle"),
      presets: MESSAGE_SCHEDULE_PRESETS.map((preset) => ({
        key: preset,
        label: schedulePresetLabel(
          t,
          preset,
          resolveMessageSchedulePreset(preset),
        ),
        resolve: () => resolveMessageSchedulePreset(preset),
        value: "date",
      })),
      customLabel: tChat("reminders.custom"),
      customTitle: tChat("scheduledMessages.rescheduleTitle"),
      confirmLabel: tChat("scheduledMessages.reschedule"),
      initial: new Date(current.scheduledFor),
      onConfirm: async (time) =>
        (await app.scheduledMessages.edit(id, { scheduledFor: time })).ok,
    });
  };

  const scheduledPosts = app.posts.all
    .filter((post) => post.isScheduled)
    .slice()
    .sort(
      (first, second) =>
        (first.scheduledFor?.getTime() ?? 0) -
        (second.scheduledFor?.getTime() ?? 0),
    );

  const hasNothing =
    scheduledMessages.length === 0 && scheduledPosts.length === 0;

  if (hasNothing && postsLoading)
    return <InboxListSkeleton label={t("notifications.loading")} />;

  if (hasNothing)
    return (
      <InboxEmptyState
        icon={
          <PaperPlaneTiltIcon size={40} weight="duotone" color={iconColor} />
        }
        title={t("notifications.emptyScheduledTitle")}
        description={
          <Trans
            t={t}
            i18nKey="notifications.emptyScheduledDescription"
            components={{ bold: BoldText }}
          />
        }
      />
    );

  return (
    <Box style={{ gap: 10 }}>
      {scheduledMessages.length > 0 && (
        <SectionLabel>{tChat("scheduledMessages.messages")}</SectionLabel>
      )}
      {scheduledMessages.map((scheduled) => {
        const channel = app.channels.get(scheduled.channelId);
        const isFailed = scheduled.status === "failed";
        const isSending = scheduled.status === "sending";
        return (
          <InboxCard
            key={scheduled.id}
            icon={<ChannelAvatar channel={channel} />}
            title={channelCardTitle(channel, t)}
            subtitle={
              isSending
                ? tChat("scheduledMessages.sending")
                : tChat("scheduledMessages.sendsAt", {
                    time: formatScheduleTime(scheduled.scheduledFor),
                  })
            }
          >
            <Box style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 8 }}>
              {scheduled.content ? (
                <Typography level="body-sm">{scheduled.content}</Typography>
              ) : null}
              {scheduled.attachments.length > 0 && (
                <Typography level="body-xs" textColor="muted">
                  {tChat("scheduledMessages.attachmentCount", {
                    count: scheduled.attachments.length,
                  })}
                </Typography>
              )}
              {isFailed && (
                <Typography level="body-xs" weight="bold">
                  {tChat("scheduledMessages.failed", {
                    reason: scheduled.failureReason ?? "",
                  })}
                </Typography>
              )}
              {!isSending && (
                <Box style={{ flexDirection: "row", gap: 6 }}>
                  <Button
                    size="sm"
                    variant="soft"
                    onPress={() =>
                      void app.scheduledMessages.sendNow(scheduled.id)
                    }
                  >
                    {isFailed
                      ? tChat("scheduledMessages.retry")
                      : tChat("scheduledMessages.sendNow")}
                  </Button>
                  <Button
                    size="sm"
                    variant="plain"
                    onPress={() => openReschedule(scheduled.id)}
                  >
                    {tChat("scheduledMessages.reschedule")}
                  </Button>
                  <Button
                    size="sm"
                    variant="plain"
                    onPress={() => openEditScheduled(scheduled.id)}
                  >
                    {tChat("scheduledMessages.editText")}
                  </Button>
                  <Button
                    size="sm"
                    variant="plain"
                    color="danger"
                    onPress={() =>
                      void app.scheduledMessages.cancel(scheduled.id)
                    }
                  >
                    {tChat("scheduledMessages.cancel")}
                  </Button>
                </Box>
              )}
            </Box>
          </InboxCard>
        );
      })}
      {scheduledPosts.length > 0 && (
        <SectionLabel>{tChat("scheduledMessages.posts")}</SectionLabel>
      )}
      {scheduledPosts.map((post) => (
        <ScheduledPostCard key={post.id} post={post} />
      ))}
    </Box>
  );
});
