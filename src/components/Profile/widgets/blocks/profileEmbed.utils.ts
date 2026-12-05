import type { ProfileEmbedKind } from "@mutualzz/types";

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

const parseUrl = (url: string) => {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(
      trimmed.startsWith("http") ? trimmed : `https://${trimmed}`,
    );
    return {
      parsed,
      host: parsed.hostname.replace(/^www\./, "").toLowerCase(),
      path: parsed.pathname,
    };
  } catch {
    return null;
  }
};

const youtubeEmbedUrl = (parsed: URL, host: string, path: string) => {
  if (!host.includes("youtube.com") && host !== "youtu.be") return null;
  const videoFromQuery = parsed.searchParams.get("v");
  const videoFromPath = path.match(
    /\/(?:watch\/|embed\/|shorts\/|live\/|v\/)([a-zA-Z0-9_-]{11})/,
  )?.[1];
  const videoFromShort =
    host === "youtu.be" ? path.slice(1).split(/[/?#]/)[0] : null;
  const videoId =
    (videoFromQuery && YOUTUBE_ID_PATTERN.test(videoFromQuery)
      ? videoFromQuery
      : null) ??
    videoFromPath ??
    (videoFromShort && YOUTUBE_ID_PATTERN.test(videoFromShort)
      ? videoFromShort
      : null);
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
};

const spotifyEmbedUrl = (host: string, path: string) => {
  if (!host.includes("spotify.com")) return null;
  const match = path.match(
    /^\/(track|album|playlist|artist|episode|show)\/([a-zA-Z0-9]+)/,
  );
  return match
    ? `https://open.spotify.com/embed/${match[1]}/${match[2]}`
    : null;
};

const soundcloudEmbedUrl = (host: string, path: string) => {
  if (!host.includes("soundcloud.com")) return null;
  const segments = path.split("/").filter(Boolean);
  const isTrack = segments.length === 2;
  const isSet = segments.length === 3 && segments[1] === "sets";
  if (!isTrack && !isSet) return null;
  const href = `https://soundcloud.com/${segments.join("/")}`;
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(href)}&color=%23ff5500&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`;
};

const appleEmbedUrl = (host: string, path: string) => {
  if (!host.includes("music.apple.com")) return null;
  const match = path.match(
    /^\/([a-z]{2})\/(album|playlist|artist|song|music-video)\/[^/]+\/([^/?#]+)/,
  );
  if (!match) return null;
  const [, , type, id] = match;
  const embedType = type === "music-video" ? "song" : type;
  return `https://embed.music.apple.com/us/${embedType}/${id}`;
};

const buildEmbedUrl = (kind: ProfileEmbedKind, url: string) => {
  const target = parseUrl(url);
  if (!target) return null;
  const { parsed, host, path } = target;
  switch (kind) {
    case "youtube":
      return youtubeEmbedUrl(parsed, host, path);
    case "spotify":
      return spotifyEmbedUrl(host, path);
    case "soundcloud":
      return soundcloudEmbedUrl(host, path);
    case "appleMusic":
      return appleEmbedUrl(host, path);
    default:
      return null;
  }
};

const DETECTABLE_KINDS: ProfileEmbedKind[] = [
  "youtube",
  "spotify",
  "appleMusic",
  "soundcloud",
];

export const getEmbedKindForUrl = (url: string): ProfileEmbedKind | null =>
  DETECTABLE_KINDS.find((kind) => buildEmbedUrl(kind, url)) ?? null;

export const getIframeEmbedUrl = (
  kind: ProfileEmbedKind,
  url: string | null | undefined,
) => (url ? buildEmbedUrl(kind, url) : null);
