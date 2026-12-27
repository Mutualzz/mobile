import {
  widgetsFromProfile,
  type ProfileMobileWidget,
} from "@components/Profile/widgets/profileWidgetModel";
import type {
  APIBadgeSettings,
  APIDisplayNameStyle,
  APIProfileBlock,
  APIProfileMobileLayoutEntry,
  APIProfileTheme,
  APITypingEmojis,
  APIUserProfileSnapshot,
  ProfileBackgroundImageFit,
  TypingEmojiAnimation,
} from "@mutualzz/types";
import {
  createProfileMusicDraft,
  type ProfileMusicDraft,
} from "@utils/profileMusic";

export interface MainProfileForm {
  bio: string;
  pronouns: string;
  banner: string | null;
  backgroundColor: string;
  backgroundImage: string | null;
  backgroundImageFit: ProfileBackgroundImageFit | null;
  pageFontFamily: string;
  theme: APIProfileTheme | null;
  displayNameStyle: APIDisplayNameStyle | null;
  typingEmojis: APITypingEmojis | null;
  typingEmojiAnimation: TypingEmojiAnimation | null;
  typingText: string | null;
  badgeSettings: APIBadgeSettings | null;
  music: ProfileMusicDraft;
  blocks: APIProfileBlock[];
  mobileBlocks: ProfileMobileWidget[];
}

export const formFromProfile = (
  source: Omit<APIUserProfileSnapshot, "mobileLayout"> & {
    mobileLayout?: APIProfileMobileLayoutEntry[] | null;
  },
): MainProfileForm => {
  const { blocks, widgets } = widgetsFromProfile(source);
  return {
    bio: source.bio ?? "",
    pronouns: source.pronouns ?? "",
    banner: source.banner ?? null,
    backgroundColor: source.backgroundColor ?? "",
    backgroundImage: source.backgroundImage ?? null,
    backgroundImageFit: source.backgroundImageFit ?? null,
    pageFontFamily: source.pageFontFamily ?? "",
    theme: source.theme ?? null,
    displayNameStyle: source.displayNameStyle ?? null,
    typingEmojis: source.typingEmojis ?? null,
    typingEmojiAnimation: source.typingEmojiAnimation ?? null,
    typingText: source.typingText ?? null,
    badgeSettings: source.badgeSettings ?? null,
    music: createProfileMusicDraft(source.profileMusic),
    blocks,
    mobileBlocks: widgets,
  };
};
