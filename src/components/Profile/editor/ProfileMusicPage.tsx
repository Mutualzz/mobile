import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { AppleMusicAttribution } from "@components/Profile/AppleMusicAttribution";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import type { APIProfileMusicSearchTrack } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import {
  CircularProgress,
  Input,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@utils/errors";
import {
  EMPTY_PROFILE_MUSIC_DRAFT,
  isProfileMusicAudioHash,
  type ProfileMusicDraft,
} from "@utils/profileMusic";
import * as DocumentPicker from "expo-document-picker";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { MagnifyingGlassIcon, MusicNotesIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const SEARCH_DEBOUNCE_MS = 650;
const MIN_SEARCH_LENGTH = 3;

const TrackArtwork = ({
  image,
  size,
}: {
  image?: string | null;
  size: number;
}) => {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.artwork,
        {
          width: size,
          height: size,
          backgroundColor: formatColor(theme.colors.neutral, {
            alpha: 10,
            format: "hexa",
          }),
        },
      ]}
    >
      {image ? (
        <Image
          source={{ uri: image }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      ) : (
        <MusicNotesIcon
          size={size <= 40 ? 16 : 20}
          color={String(theme.typography.colors.muted)}
        />
      )}
    </View>
  );
};

interface Props {
  value: ProfileMusicDraft;
  onChange: (value: ProfileMusicDraft) => void;
}

export const ProfileMusicPage = observer(({ value, onChange }: Props) => {
  const { t } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const [music, setMusic] = useState(value);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_SEARCH_LENGTH) {
      setDebouncedQuery("");
      return;
    }
    const timer = setTimeout(
      () => setDebouncedQuery(trimmed),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [query]);

  const trimmedQuery = query.trim();
  const isDebouncing =
    trimmedQuery.length >= MIN_SEARCH_LENGTH && trimmedQuery !== debouncedQuery;

  const { data, isFetching } = useQuery({
    queryKey: ["profile-music-search", debouncedQuery],
    enabled: debouncedQuery.length >= MIN_SEARCH_LENGTH,
    staleTime: 60_000,
    queryFn: () => app.profiles.searchMusic(debouncedQuery, { limit: 8 }),
  });

  const apply = (patch: Partial<ProfileMusicDraft>) => {
    const next = { ...music, ...patch };
    setMusic(next);
    onChange(next);
  };

  const clearMusic = () => {
    setMusic(EMPTY_PROFILE_MUSIC_DRAFT);
    onChange(EMPTY_PROFILE_MUSIC_DRAFT);
    setQuery("");
    setDebouncedQuery("");
  };

  const selectTrack = (track: APIProfileMusicSearchTrack) => {
    if (!track.previewUrl) return;
    apply({
      ...EMPTY_PROFILE_MUSIC_DRAFT,
      trackId: track.id,
      trackSource: track.source,
      trackSelection: track,
    });
    setQuery("");
    setDebouncedQuery("");
  };

  const uploadMp3 = async () => {
    if (uploading) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ["audio/mpeg"],
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;

    const label = tSettings("profile.inspector.assetLabels.profileMusic");
    if (/\.wav$/i.test(asset.name)) {
      app.toasts.error(tSettings("profile.inspector.wavNotSupported"));
      return;
    }

    setUploading(true);
    try {
      const uploaded = await app.profiles.uploadAsset("music", {
        uri: asset.uri,
        type: asset.mimeType ?? "audio/mpeg",
        name: asset.name,
      });
      apply({
        ...EMPTY_PROFILE_MUSIC_DRAFT,
        url: uploaded.hash,
      });
      app.toasts.success(
        tSettings("profile.inspector.assetUploaded", { label }),
      );
    } catch (error) {
      app.toasts.error(
        getErrorMessage(
          error,
          tSettings("profile.inspector.failedUploadAsset", { label }),
        ),
      );
    } finally {
      setUploading(false);
    }
  };

  const selection = music.trackId ? music.trackSelection : null;
  const uploaded = !music.trackId && isProfileMusicAudioHash(music.url);
  const showResults = debouncedQuery.length >= MIN_SEARCH_LENGTH;
  const resultBorder = formatColor(theme.colors.neutral, {
    alpha: 30,
    format: "hexa",
  });

  return (
    <SheetPage>
      <View style={styles.body}>
        {selection ? (
          <Paper variant="soft" style={styles.selected}>
            <TrackArtwork image={selection.image} size={72} />
            <View style={styles.selectedText}>
              <Typography level="body-sm" weight={600} style={styles.centered}>
                {selection.name}
              </Typography>
              {selection.artists ? (
                <Typography
                  level="body-xs"
                  style={[styles.centered, styles.dimmed]}
                >
                  {selection.artists}
                </Typography>
              ) : null}
              <Typography
                level="body-xs"
                style={[styles.centered, styles.faint]}
              >
                {tSettings("profile.music.preview30s")}
              </Typography>
            </View>
            <AppleMusicAttribution trackUrl={selection.trackUrl} />
            <Button size="sm" color="neutral" fullWidth onPress={clearMusic}>
              {t("remove")}
            </Button>
          </Paper>
        ) : uploaded ? (
          <>
            <View style={styles.uploadedRow}>
              <Typography level="body-sm" style={styles.uploadedLabel}>
                {tSettings("profile.inspector.mp3Uploaded")}
              </Typography>
              <Button size="sm" color="neutral" onPress={clearMusic}>
                {tSettings("profile.remove")}
              </Button>
            </View>
            <SettingsSection title={tSettings("profile.inspector.trackInfo")}>
              <Input
                value={music.title ?? ""}
                onChangeText={(next) => apply({ title: next || null })}
                placeholder={tSettings("profile.inspector.songTitle")}
              />
              <Input
                value={music.authorName ?? ""}
                onChangeText={(next) => apply({ authorName: next || null })}
                placeholder={tSettings("profile.inspector.artists")}
              />
            </SettingsSection>
          </>
        ) : (
          <>
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder={tSettings("profile.music.searchSongs")}
              startDecorator={
                <MagnifyingGlassIcon
                  size={16}
                  color={String(theme.typography.colors.muted)}
                />
              }
              autoCapitalize="none"
              returnKeyType="search"
            />
            {trimmedQuery.length > 0 &&
            trimmedQuery.length < MIN_SEARCH_LENGTH ? (
              <Typography level="body-xs" style={styles.faint}>
                {tSettings("profile.music.typeAtLeast", {
                  min: MIN_SEARCH_LENGTH,
                })}
              </Typography>
            ) : null}
            {showResults ? (
              <View style={[styles.results, { borderColor: resultBorder }]}>
                {isDebouncing || isFetching ? (
                  <View style={styles.status}>
                    {isFetching ? <CircularProgress size={14} /> : null}
                    <Typography level="body-xs" style={styles.dimmed}>
                      {isDebouncing
                        ? tSettings("profile.music.waitingToType")
                        : tSettings("profile.music.searching")}
                    </Typography>
                  </View>
                ) : data?.tracks?.length ? (
                  <>
                    {data.tracks.map((track) => (
                      <Pressable
                        key={track.id}
                        accessibilityRole="button"
                        disabled={!track.previewUrl}
                        onPress={() => selectTrack(track)}
                        style={({ pressed }) => [
                          styles.result,
                          {
                            opacity: track.previewUrl ? 1 : 0.45,
                            backgroundColor: pressed
                              ? formatColor(theme.colors.neutral, {
                                  alpha: 10,
                                  format: "hexa",
                                })
                              : undefined,
                          },
                        ]}
                      >
                        <TrackArtwork image={track.image} size={40} />
                        <View style={styles.resultText}>
                          <Typography
                            level="body-sm"
                            weight={600}
                            numberOfLines={2}
                          >
                            {track.name}
                          </Typography>
                          {track.artists ? (
                            <Typography
                              level="body-xs"
                              numberOfLines={1}
                              style={styles.dimmed}
                            >
                              {track.artists}
                            </Typography>
                          ) : null}
                          <Typography level="body-xs" style={styles.faint}>
                            {track.previewUrl
                              ? tSettings("profile.music.preview30s")
                              : tSettings("profile.music.noPreview")}
                          </Typography>
                        </View>
                      </Pressable>
                    ))}
                    <AppleMusicAttribution showBadge={false} />
                  </>
                ) : (
                  <Typography level="body-xs" style={styles.dimmed}>
                    {tSettings("profile.music.noTracksFound")}
                  </Typography>
                )}
              </View>
            ) : null}

            <Input
              value={music.url ?? ""}
              onChangeText={(next) =>
                apply({
                  ...EMPTY_PROFILE_MUSIC_DRAFT,
                  url: next || null,
                })
              }
              placeholder={tSettings(
                "profile.inspector.youtubeOrAppleMusicLink",
              )}
              autoCapitalize="none"
              keyboardType="url"
            />
            <View style={styles.actions}>
              <Button
                size="sm"
                color="neutral"
                disabled={uploading}
                onPress={() => void uploadMp3()}
              >
                {uploading
                  ? tSettings("expressions.uploading")
                  : tSettings("profile.inspector.uploadMp3")}
              </Button>
              {music.url ? (
                <Button size="sm" color="neutral" onPress={clearMusic}>
                  {tSettings("profile.inspector.clear")}
                </Button>
              ) : null}
            </View>
            <Typography level="body-xs" textColor="muted">
              {tSettings("profile.inspector.profileMusicHint")}
            </Typography>
          </>
        )}
      </View>
    </SheetPage>
  );
});

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  artwork: {
    borderRadius: 8,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  selected: {
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
  },
  selectedText: {
    alignItems: "center",
    gap: 2,
  },
  centered: {
    textAlign: "center",
  },
  dimmed: {
    opacity: 0.7,
  },
  faint: {
    opacity: 0.5,
  },
  uploadedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  uploadedLabel: {
    flex: 1,
    opacity: 0.8,
  },
  results: {
    gap: 4,
    padding: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 4,
  },
  result: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 6,
    borderRadius: 8,
  },
  resultText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
});
