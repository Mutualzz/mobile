import {
  isShownWidgetBlock,
  sortWidgetBlocks,
} from "@components/Profile/widgets/profileWidget.constants";
import type {
  APIBadgeSettings,
  APIDisplayNameStyle,
  APIMobileProfileBlock,
  APIProfileBlock,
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
  mobileBlocks: APIMobileProfileBlock[];
}

export const toEditableMobileBlocks = (
  blocks: readonly APIMobileProfileBlock[] | null | undefined,
): APIMobileProfileBlock[] =>
  sortWidgetBlocks(
    JSON.parse(JSON.stringify(blocks ?? [])) as APIMobileProfileBlock[],
  )
    .filter(isShownWidgetBlock)
    .map((block, index) => ({ ...block, order: index }));

export const formFromProfile = (
  source: Omit<APIUserProfileSnapshot, "mobileBlocks"> & {
    mobileBlocks?: APIMobileProfileBlock[] | null;
  },
): MainProfileForm => ({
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
  blocks: JSON.parse(JSON.stringify(source.blocks ?? [])) as APIProfileBlock[],
  mobileBlocks: toEditableMobileBlocks(source.mobileBlocks),
});
