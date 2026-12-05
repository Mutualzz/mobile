import { ActivityIcon } from "@components/Presence/ActivityIcon";
import { useLyricLine } from "@hooks/useLyricLine";
import { useNow } from "@hooks/useNow";
import { useAppStore } from "@hooks/useStores";
import {
  activityTypeLabelKey,
  formatTrackClock,
  getActivityProgress,
  getNonCustomActivities,
} from "@mutualzz/client";
import type {
  MobileProfileNowPlayingBlock,
  PresencePayload,
  ProfileBlockSize,
  Snowflake,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { MusicNotesIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const PROGRESS_TICK_MS = 1000;

export const getListeningActivity = (
  presence: PresencePayload | null | undefined,
) =>
  presence && presence.status !== "offline"
    ? (getNonCustomActivities(presence).find(
        (activity) => activity.type === "listening",
      ) ?? null)
    : null;

interface Props {
  block: MobileProfileNowPlayingBlock;
  size: ProfileBlockSize;
  userId: Snowflake;
}

export const ProfileNowPlayingWidgetView = observer(
  ({ size, userId }: Props) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { theme } = useTheme();
    const now = useNow(PROGRESS_TICK_MS);
    const listening = getListeningActivity(app.presence.get(userId));
    const lyricLine = useLyricLine(listening);
    const accent = String(theme.colors.success);
    const large = size === "l";
    const artworkSize = large ? 72 : 56;

    if (!listening) {
      return (
        <View style={[styles.container, styles.idle]}>
          <MusicNotesIcon
            size={20}
            weight="fill"
            color={String(theme.typography.colors.muted)}
          />
          <Typography level="body-sm" textColor="muted" style={styles.shrink}>
            {t("profile.nowPlaying.idle")}
          </Typography>
        </View>
      );
    }

    const progress = getActivityProgress(listening, now);
    const typeKey = activityTypeLabelKey(listening.type);
    const title = listening.details?.trim() || listening.name;
    const artist = listening.state?.trim();

    return (
      <View style={styles.container}>
        <View style={styles.row}>
          <ActivityIcon
            activity={listening}
            size={artworkSize}
            color={accent}
            borderRadius={8}
            fetchFallback
          />
          <View style={styles.text}>
            <Typography
              level="body-xs"
              weight={700}
              numberOfLines={1}
              style={styles.kicker}
            >
              {typeKey
                ? `${tCommon(typeKey)} · ${listening.name}`
                : listening.name}
            </Typography>
            <Typography
              level={large ? "title-md" : "body-md"}
              weight={800}
              numberOfLines={1}
            >
              {title}
            </Typography>
            {artist ? (
              <Typography
                level="body-sm"
                numberOfLines={1}
                style={styles.artist}
              >
                {artist}
              </Typography>
            ) : null}
            {lyricLine && large ? (
              <View style={styles.lyric}>
                <MusicNotesIcon size={12} weight="fill" color={accent} />
                <Typography
                  level="body-xs"
                  numberOfLines={1}
                  style={[styles.shrink, styles.lyricText]}
                >
                  {lyricLine}
                </Typography>
              </View>
            ) : null}
          </View>
        </View>

        {progress ? (
          <View style={styles.progress}>
            <View
              style={[
                styles.track,
                {
                  backgroundColor: formatColor(
                    theme.typography.colors.primary,
                    { alpha: 15, format: "hexa" },
                  ),
                },
              ]}
            >
              <View
                style={[
                  styles.fill,
                  {
                    width: `${progress.fraction * 100}%`,
                    backgroundColor: accent,
                  },
                ]}
              />
            </View>
            <View style={styles.clock}>
              <Typography level="body-xs" style={styles.clockText}>
                {formatTrackClock(progress.elapsedMs)}
              </Typography>
              <Typography level="body-xs" style={styles.clockText}>
                {formatTrackClock(progress.durationMs)}
              </Typography>
            </View>
          </View>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    padding: 12,
    gap: 8,
  },
  idle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  kicker: {
    opacity: 0.65,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  artist: {
    opacity: 0.75,
  },
  lyric: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  lyricText: {
    fontStyle: "italic",
  },
  shrink: {
    flexShrink: 1,
  },
  progress: {
    gap: 3,
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 2,
  },
  clock: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  clockText: {
    opacity: 0.6,
    fontVariant: ["tabular-nums"],
  },
});
