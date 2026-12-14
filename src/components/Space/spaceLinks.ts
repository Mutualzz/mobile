import {
  formatProfileUrlLabel,
  type ProfileLinkKind,
  resolveProfileUrl,
} from "@components/Profile/widgets/blocks/profileLink.utils";
import type { APISpaceLink } from "@mutualzz/types";

export interface SpaceLinkDisplay {
  url: string;
  kind: ProfileLinkKind;
  label: string;
}

export const isHttpsLink = (url: string) => {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};

export const spaceLinkDisplay = (url: string): SpaceLinkDisplay | null => {
  if (!isHttpsLink(url)) return null;
  const resolved = resolveProfileUrl(url);
  if (!resolved) return null;
  return {
    url,
    kind: resolved.kind,
    label:
      resolved.kind === "website"
        ? resolved.hostname
        : formatProfileUrlLabel(resolved),
  };
};

export const spaceLinkDisplays = (links: APISpaceLink[]) =>
  links
    .map((link) => spaceLinkDisplay(link.url.trim()))
    .filter((display): display is SpaceLinkDisplay => display !== null);
