import {
  type APISpaceEvent,
  type APISpaceEventForUser,
  type APISpaceEventRecurrence,
  type GatewaySpaceEventUserPayload,
  isFinalSpaceEventStatus,
  SpaceEventEntityType,
  SpaceEventFrequency,
  SpaceEventStatus,
  SpaceEventWeekday,
} from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { QueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";

export const spaceEventsQueryKey = (spaceId: string) =>
  ["spaces", spaceId, "events"] as const;

export const spaceEventInterestedQueryKey = (
  spaceId: string,
  eventId: string,
) => ["spaces", spaceId, "events", eventId, "interested"] as const;

const byStart = (left: APISpaceEvent, right: APISpaceEvent) =>
  new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime() ||
  left.id.localeCompare(right.id);

export const upsertSpaceEventInCache = (
  queryClient: QueryClient,
  event: APISpaceEvent,
  interested?: boolean,
) =>
  queryClient.setQueryData<APISpaceEventForUser[]>(
    spaceEventsQueryKey(event.spaceId),
    (events) => {
      if (!events) return events;
      const others = events.filter((candidate) => candidate.id !== event.id);
      if (isFinalSpaceEventStatus(event.status)) return others;
      const previous = events.find((candidate) => candidate.id === event.id);
      return [
        ...others,
        { ...event, interested: interested ?? previous?.interested ?? false },
      ].sort(byStart);
    },
  );

export const removeSpaceEventFromCache = (
  queryClient: QueryClient,
  spaceId: string,
  eventId: string,
) =>
  queryClient.setQueryData<APISpaceEventForUser[]>(
    spaceEventsQueryKey(spaceId),
    (events) => events?.filter((event) => event.id !== eventId),
  );

export const applySpaceEventInterest = (
  queryClient: QueryClient,
  payload: GatewaySpaceEventUserPayload,
  added: boolean,
  myId: string | undefined,
) => {
  queryClient.setQueryData<APISpaceEventForUser[]>(
    spaceEventsQueryKey(payload.spaceId),
    (events) =>
      events?.map((event) =>
        event.id === payload.eventId
          ? {
              ...event,
              interestedCount: payload.interestedCount,
              interested: payload.userId === myId ? added : event.interested,
            }
          : event,
      ),
  );
  void queryClient.invalidateQueries({
    queryKey: spaceEventInterestedQueryKey(payload.spaceId, payload.eventId),
  });
};

export const visibleSpaceEvents = (
  space: Space,
  events: APISpaceEventForUser[] | undefined,
) =>
  (events ?? []).filter(
    (event) =>
      !event.channelId ||
      space.channels.some((channel) => channel.id === event.channelId),
  );

export const eventChannel = (space: Space, event: APISpaceEvent) =>
  event.channelId
    ? (space.channels.find((channel) => channel.id === event.channelId) ?? null)
    : null;

const hasEventFlag = (
  member: SpaceMember,
  flag: "CreateEvents" | "ManageEvents",
  channel?: Channel | null,
) =>
  channel ? member.hasPermission(flag, channel) : member.hasPermission(flag);

export const canPlaceVoiceEvent = (member: SpaceMember, channel: Channel) =>
  member.canConnectToVoice(channel) &&
  (hasEventFlag(member, "CreateEvents", channel) ||
    hasEventFlag(member, "ManageEvents", channel));

export const canPlaceExternalEvent = (member: SpaceMember) =>
  hasEventFlag(member, "CreateEvents") || hasEventFlag(member, "ManageEvents");

export const eventVoiceChannels = (space: Space, member: SpaceMember) =>
  space.channels
    .filter((channel) => channel.isVoiceChannel)
    .filter((channel) => canPlaceVoiceEvent(member, channel))
    .sort((left, right) => (left.position ?? 0) - (right.position ?? 0));

export const canCreateSpaceEvents = (
  space: Space,
  member: SpaceMember | null | undefined,
) =>
  !!member &&
  (canPlaceExternalEvent(member) ||
    eventVoiceChannels(space, member).length > 0);

export const canManageSpaceEvent = (
  space: Space,
  member: SpaceMember | null | undefined,
  event: APISpaceEvent,
) => {
  if (!member) return false;
  const channel = eventChannel(space, event);
  if (event.channelId && !channel) return false;
  if (hasEventFlag(member, "ManageEvents", channel)) return true;
  return (
    hasEventFlag(member, "CreateEvents", channel) &&
    event.creatorId === member.userId
  );
};

export const isSpaceEventLive = (event: APISpaceEvent) =>
  event.status === SpaceEventStatus.Active;

export const canStartSpaceEventByHand = (event: APISpaceEvent) =>
  event.status === SpaceEventStatus.Scheduled &&
  event.entityType === SpaceEventEntityType.Voice;

export type RepeatKind =
  | "none"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "yearly"
  | "weekdays";

export const REPEAT_KINDS: RepeatKind[] = [
  "none",
  "weekly",
  "biweekly",
  "monthly",
  "yearly",
  "weekdays",
];

const WORK_WEEK = [
  SpaceEventWeekday.Monday,
  SpaceEventWeekday.Tuesday,
  SpaceEventWeekday.Wednesday,
  SpaceEventWeekday.Thursday,
  SpaceEventWeekday.Friday,
];
const WEEKEND = [SpaceEventWeekday.Saturday, SpaceEventWeekday.Sunday];

export const weekdayOf = (date: Date) =>
  ((date.getDay() + 6) % 7) as SpaceEventWeekday;

export const nthWeekdayOf = (date: Date) => Math.ceil(date.getDate() / 7);

export const localTimezone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;

const dailySetFor = (weekday: SpaceEventWeekday) =>
  WORK_WEEK.includes(weekday) ? WORK_WEEK : WEEKEND;

export const buildRecurrence = (
  kind: RepeatKind,
  startsAt: Date,
): APISpaceEventRecurrence | null => {
  const base = {
    interval: 1,
    byWeekday: null,
    byNWeekday: null,
    byMonth: null,
    byMonthDay: null,
    timezone: localTimezone(),
  };
  const weekday = weekdayOf(startsAt);

  switch (kind) {
    case "none":
      return null;
    case "weekly":
      return {
        ...base,
        frequency: SpaceEventFrequency.Weekly,
        byWeekday: [weekday],
      };
    case "biweekly":
      return {
        ...base,
        frequency: SpaceEventFrequency.Weekly,
        interval: 2,
        byWeekday: [weekday],
      };
    case "monthly":
      return {
        ...base,
        frequency: SpaceEventFrequency.Monthly,
        byNWeekday: [{ n: nthWeekdayOf(startsAt), day: weekday }],
      };
    case "yearly":
      return {
        ...base,
        frequency: SpaceEventFrequency.Yearly,
        byMonth: [startsAt.getMonth() + 1],
        byMonthDay: [startsAt.getDate()],
      };
    case "weekdays":
      return {
        ...base,
        frequency: SpaceEventFrequency.Daily,
        byWeekday: dailySetFor(weekday),
      };
  }
};

export const repeatKindOf = (
  recurrence: APISpaceEventRecurrence | null,
): RepeatKind => {
  if (!recurrence) return "none";
  switch (recurrence.frequency) {
    case SpaceEventFrequency.Weekly:
      return recurrence.interval === 2 ? "biweekly" : "weekly";
    case SpaceEventFrequency.Monthly:
      return "monthly";
    case SpaceEventFrequency.Yearly:
      return "yearly";
    case SpaceEventFrequency.Daily:
      return "weekdays";
  }
};

const weekdayName = (weekday: SpaceEventWeekday, locale: string) =>
  new Intl.DateTimeFormat(locale, { weekday: "long" }).format(
    new Date(Date.UTC(2024, 0, 1 + weekday)),
  );

const monthDayName = (month: number, day: number, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2024, month - 1, day)));

const isWeekendSet = (weekdays: SpaceEventWeekday[] | null) =>
  !!weekdays && weekdays.every((day) => WEEKEND.includes(day));

export const repeatLabel = (
  recurrence: APISpaceEventRecurrence | null,
  locale: string,
  t: TFunction<"space">,
) => {
  if (!recurrence) return t("events.repeat.none");
  const weekday = recurrence.byWeekday?.[0] ?? SpaceEventWeekday.Monday;
  switch (repeatKindOf(recurrence)) {
    case "weekly":
      return t("events.repeat.weekly", {
        weekday: weekdayName(weekday, locale),
      });
    case "biweekly":
      return t("events.repeat.biweekly", {
        weekday: weekdayName(weekday, locale),
      });
    case "monthly": {
      const target = recurrence.byNWeekday?.[0];
      return t("events.repeat.monthly", {
        nth: t(`events.repeat.nth${target?.n ?? 1}`),
        weekday: weekdayName(target?.day ?? weekday, locale),
      });
    }
    case "yearly":
      return t("events.repeat.yearly", {
        date: monthDayName(
          recurrence.byMonth?.[0] ?? 1,
          recurrence.byMonthDay?.[0] ?? 1,
          locale,
        ),
      });
    case "weekdays":
      return isWeekendSet(recurrence.byWeekday)
        ? t("events.repeat.weekends")
        : t("events.repeat.weekdays");
    default:
      return t("events.repeat.none");
  }
};

export const formatEventTime = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
