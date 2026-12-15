import { AppleMusicAttribution } from "@components/Profile/AppleMusicAttribution";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useAppStore } from "@hooks/useStores";
import type {
  APIProfileMusicSearchArtist,
  APIProfileMusicSearchTrack,
} from "@mutualzz/types";
import {
  CircularProgress,
  InputDefault,
  Stack,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { useQuery } from "@tanstack/react-query";
import { useScaledProfileMusicSizes } from "@utils/accessibilityLayout";
import { Image } from "expo-image";
import {
  CaretLeftIcon,
  MagnifyingGlassIcon,
  MicrophoneStageIcon,
  MusicNotesIcon,
} from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const SEARCH_DEBOUNCE_MS = 350;
const MIN_SEARCH_LENGTH = 2;
const SEARCH_STALE_MS = 5 * 60_000;

export function MusicTrackArt({
  image,
  round = false,
}: {
  image?: string | null;
  round?: boolean;
}) {
  const { theme } = useTheme();
  const musicSizes = useScaledProfileMusicSizes();
  const mutedColor = String(theme.typography.colors.muted);

  return (
    <View
      style={[
        styles.art,
        {
          width: musicSizes.trackArt,
          height: musicSizes.trackArt,
          borderRadius: round ? musicSizes.trackArt / 2 : 8,
          backgroundColor: theme.colors.background,
        },
      ]}
    >
      {image ? (
        <Image
          source={{ uri: image }}
          style={styles.image}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={image}
        />
      ) : round ? (
        <MicrophoneStageIcon size={18} color={mutedColor} />
      ) : (
        <MusicNotesIcon size={18} color={mutedColor} />
      )}
    </View>
  );
}

export function useProfileMusicSearch() {
  const app = useAppStore();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [openArtist, setOpenArtist] =
    useState<APIProfileMusicSearchArtist | null>(null);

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

  useEffect(() => {
    setOpenArtist(null);
  }, [debouncedQuery]);

  const searchQuery = useQuery({
    queryKey: ["profile-music-search", debouncedQuery],
    enabled: debouncedQuery.length >= MIN_SEARCH_LENGTH,
    staleTime: SEARCH_STALE_MS,
    queryFn: () => app.profiles.searchMusic(debouncedQuery),
  });

  const artistQuery = useQuery({
    queryKey: ["profile-music-artist-tracks", openArtist?.id],
    enabled: !!openArtist,
    staleTime: SEARCH_STALE_MS,
    queryFn: () => app.profiles.getMusicArtistTracks(openArtist?.id ?? ""),
  });

  const trimmedQuery = query.trim();
  const isDebouncing =
    trimmedQuery.length >= MIN_SEARCH_LENGTH && trimmedQuery !== debouncedQuery;
  const loading = openArtist
    ? artistQuery.isFetching
    : isDebouncing || searchQuery.isFetching;

  return {
    query,
    setQuery,
    trimmedQuery,
    isDebouncing,
    loading,
    openArtist,
    setOpenArtist,
    showResults: debouncedQuery.length >= MIN_SEARCH_LENGTH,
    tracks: openArtist
      ? (artistQuery.data?.tracks ?? [])
      : (searchQuery.data?.tracks ?? []),
    artists: openArtist ? [] : (searchQuery.data?.artists ?? []),
    reset: () => {
      setQuery("");
      setDebouncedQuery("");
      setOpenArtist(null);
    },
  };
}

export type ProfileMusicSearchState = ReturnType<typeof useProfileMusicSearch>;

export function ProfileMusicSearchField({
  search,
  autoFocus = false,
}: {
  search: ProfileMusicSearchState;
  autoFocus?: boolean;
}) {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const tooShort =
    search.trimmedQuery.length > 0 &&
    search.trimmedQuery.length < MIN_SEARCH_LENGTH;

  return (
    <Stack direction="column" spacing={1}>
      <InputDefault
        value={search.query}
        onChangeText={search.setQuery}
        placeholder={t("profile.music.searchSongs")}
        startDecorator={
          <MagnifyingGlassIcon
            size={16}
            color={String(theme.typography.colors.muted)}
          />
        }
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
      />
      {tooShort ? (
        <Typography level="body-xs" textColor="muted">
          {t("profile.music.typeAtLeast", { min: MIN_SEARCH_LENGTH })}
        </Typography>
      ) : null}
    </Stack>
  );
}

export function ProfileMusicSearchResults({
  search,
  onSelect,
}: {
  search: ProfileMusicSearchState;
  onSelect: (track: APIProfileMusicSearchTrack) => void;
}) {
  const { t } = useTranslation("settings");

  if (!search.showResults) return null;

  const hasResults = search.tracks.length > 0 || search.artists.length > 0;

  const selectTrack = (track: APIProfileMusicSearchTrack) => {
    if (!track.previewUrl) return;
    onSelect(track);
    search.reset();
  };

  return (
    <Stack direction="column" spacing={1.5}>
      {search.openArtist ? (
        <SheetSection
          label={t("profile.music.songsBy", {
            artist: search.openArtist.name,
          })}
        >
          <SheetRow
            label={t("profile.music.backToResults")}
            icon={CaretLeftIcon}
            onPress={() => search.setOpenArtist(null)}
          />
        </SheetSection>
      ) : null}
      {search.loading ? (
        <Stack direction="row" alignItems="center" spacing={1}>
          <CircularProgress size={14} />
          <Typography level="body-xs" textColor="muted">
            {search.isDebouncing && !search.openArtist
              ? t("profile.music.waitingToType")
              : t("profile.music.searching")}
          </Typography>
        </Stack>
      ) : null}
      {!search.loading && search.artists.length > 0 ? (
        <SheetSection label={t("profile.music.artists")}>
          {search.artists.map((artist) => (
            <SheetRow
              key={artist.id}
              label={artist.name}
              description={artist.genre ?? undefined}
              start={<MusicTrackArt round />}
              caret
              onPress={() => search.setOpenArtist(artist)}
            />
          ))}
        </SheetSection>
      ) : null}
      {!search.loading && search.tracks.length > 0 ? (
        <SheetSection
          label={search.openArtist ? undefined : t("profile.music.songs")}
        >
          {search.tracks.map((track) => (
            <SheetRow
              key={`${track.source}-${track.id}`}
              label={track.name}
              description={
                track.album
                  ? `${track.artists} · ${track.album}`
                  : track.artists
              }
              start={<MusicTrackArt image={track.image} />}
              onPress={() => selectTrack(track)}
            />
          ))}
        </SheetSection>
      ) : null}
      {!search.loading && !hasResults ? (
        <Typography level="body-xs" textColor="muted">
          {t("profile.music.noTracksFound")}
        </Typography>
      ) : null}
      {!search.loading && hasResults ? (
        <AppleMusicAttribution showBadge={false} />
      ) : null}
    </Stack>
  );
}

const styles = StyleSheet.create({
  art: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
