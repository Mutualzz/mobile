import { SpaceJoinSource, type SpaceInsightsRange } from "@mutualzz/types";
import dayjs from "dayjs";

export const insightsQueryKey = (spaceId: string, range: SpaceInsightsRange) =>
  ["space-insights", spaceId, range] as const;

export const INSIGHTS_STALE_MS = 5 * 60 * 1000;

export const JOIN_SOURCE_KEYS: Record<SpaceJoinSource, string> = {
  [SpaceJoinSource.Invite]: "invite",
  [SpaceJoinSource.Vanity]: "vanity",
  [SpaceJoinSource.Explore]: "explore",
};

export const formatInsightsTick = (day: string) => dayjs(day).format("MMM D");

export const formatInsightsDay = (day: string) =>
  dayjs(day).format("ddd, MMM D, YYYY");

export const formatInsightsDate = (day: string) =>
  dayjs(day).format("MMM D, YYYY");

export const numberFormatter = (locale: string) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

export const percentFormatter = (locale: string) =>
  new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });

export const share = (part: number, whole: number) =>
  whole > 0 ? part / whole : null;
