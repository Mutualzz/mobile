import type {
  MobileProfileCountdownBlock,
  ProfileBlockSize,
} from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import { TimerIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const REFRESH_INTERVAL_MS = 30_000;

const CountdownUnit = ({
  value,
  label,
  compact,
}: {
  value: number;
  label: string;
  compact: boolean;
}) => (
  <View style={styles.unit}>
    <Typography
      level={compact ? "title-md" : "h4"}
      weight={800}
      style={styles.number}
    >
      {value}
    </Typography>
    <Typography level="body-xs" textColor="muted" numberOfLines={1}>
      {label}
    </Typography>
  </View>
);

interface Props {
  block: MobileProfileCountdownBlock;
  size: ProfileBlockSize;
}

export function ProfileCountdownWidgetView({ block, size }: Props) {
  const { t } = useTranslation("settings");
  const [now, setNow] = useState(() => Date.now());
  const compact = size === "s";

  useEffect(() => {
    const intervalId = setInterval(
      () => setNow(Date.now()),
      REFRESH_INTERVAL_MS,
    );
    return () => clearInterval(intervalId);
  }, []);

  const target = dayjs(block.targetAt);
  const isValid = target.isValid();
  const remaining = isValid ? target.valueOf() - now : 0;

  const content = (() => {
    if (!isValid) {
      return (
        <Typography level="body-sm" textColor="muted" style={styles.centered}>
          {t("profile.countdown.pickDate")}
        </Typography>
      );
    }

    if (remaining > 0) {
      return (
        <View style={styles.units}>
          <CountdownUnit
            value={Math.floor(remaining / DAY_MS)}
            label={t("profile.countdown.days")}
            compact={compact}
          />
          <CountdownUnit
            value={Math.floor((remaining % DAY_MS) / HOUR_MS)}
            label={t("profile.countdown.hours")}
            compact={compact}
          />
          <CountdownUnit
            value={Math.floor((remaining % HOUR_MS) / MINUTE_MS)}
            label={t("profile.countdown.minutes")}
            compact={compact}
          />
        </View>
      );
    }

    const nowDate = dayjs(now);
    return (
      <Typography
        level={compact ? "title-md" : "h4"}
        weight={800}
        style={styles.centered}
      >
        {target.isSame(nowDate, "day")
          ? t("profile.countdown.today")
          : t("profile.countdown.happened", {
              relative: target.from(nowDate),
            })}
      </Typography>
    );
  })();

  return (
    <View style={[styles.container, { padding: compact ? 10 : 14 }]}>
      <View style={styles.titleRow}>
        <TimerIcon size={compact ? 14 : 16} weight="fill" />
        <Typography
          level={compact ? "body-xs" : "body-sm"}
          weight="bold"
          numberOfLines={1}
          style={styles.title}
        >
          {block.title?.trim() || t("profile.blocks.countdown")}
        </Typography>
      </View>
      {content}
      {isValid && !compact ? (
        <Typography level="body-xs" textColor="muted" numberOfLines={1}>
          {target.toDate().toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </Typography>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
    maxWidth: "100%",
  },
  title: {
    flexShrink: 1,
  },
  units: {
    flexDirection: "row",
    width: "100%",
    gap: 4,
  },
  unit: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  number: {
    fontVariant: ["tabular-nums"],
  },
  centered: {
    textAlign: "center",
  },
});
