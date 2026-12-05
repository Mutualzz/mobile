import type {
  APIProfileMusic,
  APIProfileMusicSearchTrack,
} from "@mutualzz/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AppStore } from "@stores/App.store";
import type { UserProfile } from "@stores/objects/UserProfile";
import i18n from "../i18n";

const VOLUME_STORAGE_KEY = "mutualzz.profile-music-volume";

export const DEFAULT_PROFILE_MUSIC_VOLUME = 45;

const clampVolume = (percent: number) =>
  Math.min(100, Math.max(0, Math.round(percent)));

export async function readProfileMusicVolumePercent() {
  try {
    const raw = await AsyncStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw == null) return DEFAULT_PROFILE_MUSIC_VOLUME;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_PROFILE_MUSIC_VOLUME;
    return clampVolume(parsed);
  } catch {
    return DEFAULT_PROFILE_MUSIC_VOLUME;
  }
}

export function writeProfileMusicVolumePercent(percent: number) {
  const clamped = clampVolume(percent);
  AsyncStorage.setItem(VOLUME_STORAGE_KEY, String(clamped)).catch(() => {
    return;
  });
  return clamped;
}

export function profileMusicVolumeToGain(percent: number) {
  const normalized = Math.min(1, Math.max(0, percent / 100));
  return normalized * normalized;
}

export const getProfileMusicLabel = (music: APIProfileMusic) => {
  if (music.title) return music.title;
  if (music.audioHash)
    return i18n.t("profile.music.uploadedTrack", { ns: "settings" });
  try {
    return new URL(music.url).hostname.replace(/^www\./, "");
  } catch {
    return i18n.t("profile.music.fallbackTitle", { ns: "settings" });
  }
};

export const hasPreviewProfileMusic = (music: APIProfileMusic) =>
  !!music.previewUrl || !!music.audioHash || !!music.musicTrack;

export const getHiddenEmbedPlaybackUrl = (
  music: APIProfileMusic,
): string | null => {
  if (music.audioHash) return null;
  const embed = music.youtube ?? music.apple;
  if (!embed) return null;
  const separator = embed.embedUrl.includes("?") ? "&" : "?";
  return `${embed.embedUrl}${separator}autoplay=1&playsinline=1`;
};

export const getProfileMusicPlaybackUrl = (
  profile: UserProfile,
  music: APIProfileMusic,
) => {
  if (music.audioHash)
    return profile.constructProfileMusicAudioUrl(music.audioHash);
  return music.previewUrl ?? null;
};

export const resolveProfileMusicPlaybackUrl = async (
  app: AppStore,
  profile: UserProfile,
  music: APIProfileMusic,
) => {
  if (music.audioHash)
    return profile.constructProfileMusicAudioUrl(music.audioHash);

  if (music.musicTrack) {
    try {
      const data = await app.rest.get<{ previewUrl: string }>(
        "/@me/profile/music/preview",
        { source: music.musicTrack.source, id: music.musicTrack.id },
      );
      return data.previewUrl;
    } catch {
      return music.previewUrl ?? null;
    }
  }

  return music.previewUrl ?? null;
};

export const canPlayProfileMusic = (
  profile: UserProfile,
  music: APIProfileMusic,
) =>
  !!getProfileMusicPlaybackUrl(profile, music) ||
  !!music.musicTrack ||
  !!getHiddenEmbedPlaybackUrl(music);

export interface ProfileMusicDraft {
  url: string | null;
  trackId: string | null;
  trackSource: "itunes" | null;
  trackSelection: APIProfileMusicSearchTrack | null;
  title: string | null;
  authorName: string | null;
}

export const EMPTY_PROFILE_MUSIC_DRAFT: ProfileMusicDraft = {
  url: null,
  trackId: null,
  trackSource: null,
  trackSelection: null,
  title: null,
  authorName: null,
};

const AUDIO_HASH_PATTERN = /^[a-f0-9_]+$/i;

export const isProfileMusicAudioHash = (value: string | null | undefined) =>
  !!value && AUDIO_HASH_PATTERN.test(value);

export const createProfileMusicDraft = (
  music: APIProfileMusic | null | undefined,
): ProfileMusicDraft => {
  if (!music) return EMPTY_PROFILE_MUSIC_DRAFT;

  if (music.musicTrack) {
    return {
      ...EMPTY_PROFILE_MUSIC_DRAFT,
      trackId: music.musicTrack.id,
      trackSource: music.musicTrack.source,
      trackSelection: {
        source: music.musicTrack.source,
        id: music.musicTrack.id,
        name: music.title ?? "",
        artists: music.authorName ?? "",
        image: music.image ?? null,
        previewUrl: music.previewUrl ?? null,
        trackUrl: music.url,
      },
    };
  }

  if (music.audioHash) {
    return {
      ...EMPTY_PROFILE_MUSIC_DRAFT,
      url: music.audioHash,
      title: music.title ?? null,
      authorName: music.authorName ?? null,
    };
  }

  return { ...EMPTY_PROFILE_MUSIC_DRAFT, url: music.url };
};

export const sameProfileMusicDraft = (
  first: ProfileMusicDraft,
  second: ProfileMusicDraft,
) =>
  first.trackId === second.trackId &&
  (first.trackId
    ? true
    : (first.url ?? "").trim() === (second.url ?? "").trim() &&
      (first.title ?? "") === (second.title ?? "") &&
      (first.authorName ?? "") === (second.authorName ?? ""));

export const hasProfileMusicDraft = (draft: ProfileMusicDraft) =>
  !!draft.trackId || !!draft.url?.trim();

export const buildProfileMusicSaveFields = (draft: ProfileMusicDraft) => {
  if (draft.trackId) {
    return {
      profileMusicUrl: null,
      profileMusicTrackId: draft.trackId,
      profileMusicTrackSource: draft.trackSource ?? "itunes",
      profileMusicTitle: null,
      profileMusicAuthorName: null,
    };
  }

  const url = draft.url?.trim() || null;
  const uploaded = isProfileMusicAudioHash(url);
  return {
    profileMusicUrl: url,
    profileMusicTrackId: null,
    profileMusicTrackSource: null,
    profileMusicTitle: uploaded ? draft.title?.trim() || null : null,
    profileMusicAuthorName: uploaded ? draft.authorName?.trim() || null : null,
  };
};

export const describeProfileMusicDraft = (draft: ProfileMusicDraft) => {
  if (draft.trackSelection) return draft.trackSelection.name;
  if (isProfileMusicAudioHash(draft.url))
    return (
      draft.title?.trim() ||
      i18n.t("profile.music.uploadedTrack", { ns: "settings" })
    );
  if (!draft.url?.trim()) return null;
  try {
    return new URL(draft.url.trim()).hostname.replace(/^www\./, "");
  } catch {
    return draft.url.trim();
  }
};
