import { parseTimestamp, type TimestampStyle } from "@mutualzz/client";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const RELATIVE_UNITS: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] =
  [
    { unit: "second", seconds: 1 },
    { unit: "minute", seconds: MINUTE },
    { unit: "hour", seconds: HOUR },
    { unit: "day", seconds: DAY },
    { unit: "month", seconds: MONTH },
    { unit: "year", seconds: YEAR },
  ];

const ABSOLUTE_FORMATS: Record<
  Exclude<TimestampStyle, "R">,
  Intl.DateTimeFormatOptions
> = {
  t: { timeStyle: "short" },
  T: { timeStyle: "medium" },
  d: { dateStyle: "short" },
  D: { dateStyle: "long" },
  f: { dateStyle: "long", timeStyle: "short" },
  F: { dateStyle: "full", timeStyle: "short" },
};

export const formatAbsoluteTimestamp = (
  seconds: number,
  style: Exclude<TimestampStyle, "R">,
  locale: string,
) =>
  new Intl.DateTimeFormat(locale, ABSOLUTE_FORMATS[style]).format(
    seconds * 1000,
  );

export const formatRelativeTimestamp = (
  seconds: number,
  now: number,
  locale: string,
) => {
  if (typeof Intl.RelativeTimeFormat !== "function")
    return formatAbsoluteTimestamp(seconds, "f", locale);

  const difference = Math.round(seconds - now / 1000);
  const distance = Math.abs(difference);

  const unitIndex = RELATIVE_UNITS.findIndex(
    ({ seconds: unitSeconds }, index) => {
      const nextUnit = RELATIVE_UNITS[index + 1];
      return (
        !nextUnit ||
        Math.round(distance / unitSeconds) * unitSeconds < nextUnit.seconds
      );
    },
  );
  const { unit, seconds: unitSeconds } = RELATIVE_UNITS[unitIndex];

  return new Intl.RelativeTimeFormat(locale).format(
    Math.sign(difference) * Math.round(distance / unitSeconds),
    unit,
  );
};

export const getRelativeTimestampInterval = (seconds: number, now: number) =>
  Math.abs(seconds - now / 1000) < 2 * MINUTE ? 1000 : 30_000;

export const formatTimestampLabel = (raw: string, locale: string) => {
  const timestamp = parseTimestamp(raw);
  if (!timestamp) return null;
  return timestamp.style === "R"
    ? formatRelativeTimestamp(timestamp.seconds, Date.now(), locale)
    : formatAbsoluteTimestamp(timestamp.seconds, timestamp.style, locale);
};
