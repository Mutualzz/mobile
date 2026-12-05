import { AppleMusicAttribution } from "@components/Profile/AppleMusicAttribution";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import type { APIProfileMusic } from "@mutualzz/types";
import { Slider, Typography, useTheme } from "@mutualzz/ui-native";
import type { UserProfile } from "@stores/objects/UserProfile";
import {
  canPlayProfileMusic,
  getHiddenEmbedPlaybackUrl,
  getProfileMusicLabel,
  getProfileMusicPlaybackUrl,
  hasPreviewProfileMusic,
  profileMusicVolumeToGain,
  readProfileMusicVolumePercent,
  resolveProfileMusicPlaybackUrl,
  writeProfileMusicVolumePercent,
  DEFAULT_PROFILE_MUSIC_VOLUME,
} from "@utils/profileMusic";
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import {
  ArrowSquareOutIcon,
  MusicNotesIcon,
  PauseIcon,
  PlayIcon,
} from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, StyleSheet, View } from "react-native";
import WebView from "react-native-webview";

interface Props {
  music: APIProfileMusic;
  profile: UserProfile;
  autoPlay?: boolean;
}

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
};

export const ProfileMusicPlayer = observer(
  ({ music, profile, autoPlay = false }: Props) => {
    const { t } = useTranslation("common");
    const { t: tSettings } = useTranslation("settings");
    const app = useAppStore();
    const { theme } = useTheme();
    const player = useAudioPlayer(null, { updateInterval: 250 });
    const status = useAudioPlayerStatus(player);
    const playWhenLoadedRef = useRef(false);
    const loadedUrlRef = useRef<string | null>(null);
    const [embedSrc, setEmbedSrc] = useState<string | null>(null);
    const [volume, setVolume] = useState(DEFAULT_PROFILE_MUSIC_VOLUME);
    const [seekValue, setSeekValue] = useState<number | null>(null);

    const label = getProfileMusicLabel(music);
    const usesAudioPlayback = hasPreviewProfileMusic(music);
    const playable = canPlayProfileMusic(profile, music);
    const openUrl = music.url.startsWith("http") ? music.url : null;
    const isUploaded = !!music.audioHash;
    const fromItunes = !isUploaded && music.musicTrack?.source === "itunes";
    const showScrubber =
      isUploaded && !!getProfileMusicPlaybackUrl(profile, music);
    const playing = status.playing || !!embedSrc;
    const mutedText = String(theme.typography.colors.muted);

    useEffect(() => {
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {
        return;
      });
      void readProfileMusicVolumePercent().then(setVolume);
    }, []);

    useEffect(() => {
      player.volume = profileMusicVolumeToGain(volume);
    }, [player, volume]);

    useEffect(() => {
      if (!playWhenLoadedRef.current) return;
      if (!status.isLoaded) return;
      playWhenLoadedRef.current = false;
      player.play();
    }, [player, status.isLoaded]);

    useEffect(() => {
      player.pause();
      loadedUrlRef.current = null;
      setEmbedSrc(null);
    }, [
      player,
      music.audioHash,
      music.previewUrl,
      music.musicTrack?.id,
      music.url,
    ]);

    const pausePlayback = () => {
      playWhenLoadedRef.current = false;
      player.pause();
      setEmbedSrc(null);
    };

    const startPlayback = async (silent = false) => {
      if (usesAudioPlayback) {
        const nextUrl = await resolveProfileMusicPlaybackUrl(
          app,
          profile,
          music,
        );
        if (nextUrl) {
          player.volume = profileMusicVolumeToGain(volume);
          if (loadedUrlRef.current !== nextUrl) {
            loadedUrlRef.current = nextUrl;
            playWhenLoadedRef.current = true;
            player.replace({ uri: nextUrl });
            return;
          }
          if (status.didJustFinish) void player.seekTo(0);
          player.play();
          return;
        }
      }

      const nextEmbedSrc = getHiddenEmbedPlaybackUrl(music);
      if (nextEmbedSrc) {
        setEmbedSrc(nextEmbedSrc);
        return;
      }

      if (!silent) app.toasts.error(tSettings("profile.music.couldNotPlay"));
    };

    useEffect(() => {
      if (autoPlay && playable) void startPlayback(true);
    }, []);

    const togglePlayback = () => {
      if (playing) pausePlayback();
      else void startPlayback();
    };

    const duration = status.duration || 0;
    const currentTime = seekValue ?? status.currentTime ?? 0;

    return (
      <Paper
        style={styles.card}
        elevation={app.settings?.preferEmbossed ? 5 : 1}
      >
        {embedSrc ? (
          <View pointerEvents="none" style={styles.hiddenEmbed}>
            <WebView
              source={{ uri: embedSrc }}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              accessibilityLabel={tSettings("profile.music.playerA11y")}
            />
          </View>
        ) : null}

        <View style={styles.row}>
          <View style={styles.art}>
            {music.image ? (
              <Image
                source={{ uri: music.image }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
            ) : (
              <MusicNotesIcon size={20} color="rgba(255,255,255,0.85)" />
            )}
          </View>

          <View style={styles.text}>
            <Typography level="label-sm" weight={600} numberOfLines={1}>
              {label}
            </Typography>
            {music.authorName ? (
              <Typography level="body-xs" textColor="accent" numberOfLines={1}>
                {music.authorName}
              </Typography>
            ) : null}
          </View>

          <Button
            size="sm"
            color="primary"
            disabled={!playable}
            onPress={togglePlayback}
            startDecorator={
              playing ? (
                <PauseIcon size={14} weight="fill" />
              ) : (
                <PlayIcon size={14} weight="fill" />
              )
            }
          >
            {playing ? t("media.pause") : t("media.play")}
          </Button>

          {openUrl && !fromItunes ? (
            <Button
              size="sm"
              color="neutral"
              variant="plain"
              onPress={() => {
                Linking.openURL(openUrl).catch(() => {
                  return;
                });
              }}
              startDecorator={<ArrowSquareOutIcon size={14} />}
            >
              {t("open")}
            </Button>
          ) : null}
        </View>

        {fromItunes ? <AppleMusicAttribution trackUrl={openUrl} /> : null}

        {showScrubber ? (
          <View style={styles.section}>
            <Slider
              min={0}
              max={Math.max(0, duration)}
              step={0.25}
              value={Math.min(currentTime, duration || currentTime)}
              onChange={(value) => setSeekValue(value as number)}
              onChangeCommitted={(value) => {
                setSeekValue(null);
                void player.seekTo(value as number);
              }}
            />
            <View style={styles.timeRow}>
              <Typography level="body-xs" style={{ color: mutedText }}>
                {formatTime(currentTime)}
              </Typography>
              <Typography level="body-xs" style={{ color: mutedText }}>
                {formatTime(duration)}
              </Typography>
            </View>
          </View>
        ) : null}

        {usesAudioPlayback && getProfileMusicPlaybackUrl(profile, music) ? (
          <View style={styles.volumeBox}>
            <View style={styles.timeRow}>
              <Typography level="body-xs" style={{ color: mutedText }}>
                {t("media.volume")}
              </Typography>
              <Typography level="body-xs" style={{ color: mutedText }}>
                {volume}%
              </Typography>
            </View>
            <Slider
              min={0}
              max={100}
              value={volume}
              onChange={(value) =>
                setVolume(writeProfileMusicVolumePercent(value as number))
              }
            />
          </View>
        ) : null}
      </Paper>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    gap: 8,
    padding: 10,
    borderRadius: 12,
  },
  hiddenEmbed: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  art: {
    width: 40,
    height: 40,
    borderRadius: 8,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  section: {
    gap: 4,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  volumeBox: {
    gap: 4,
    padding: 8,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
});
