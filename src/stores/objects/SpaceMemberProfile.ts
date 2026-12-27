import type {
  APIBadgeSettings,
  APIDisplayNameStyle,
  APITypingEmojis,
  TypingEmojiAnimation,
  APIProfileMobileLayoutEntry,
  APIProfileBlock,
  APIProfileMusic,
  APIProfileTheme,
  APISpaceMemberProfile,
  ProfileBackgroundImageFit,
  Snowflake,
} from "@mutualzz/types";
import { makeAutoObservable } from "mobx";

export class SpaceMemberProfile {
  spaceId: Snowflake;
  userId: Snowflake;
  backgroundColor: string | null = null;
  backgroundImage: string | null = null;
  backgroundImageFit: ProfileBackgroundImageFit | null = null;
  pageFontFamily: string | null = null;
  theme: APIProfileTheme | null = null;
  displayNameStyle: APIDisplayNameStyle | null = null;
  typingEmojis: APITypingEmojis | null = null;
  typingEmojiAnimation: TypingEmojiAnimation | null = null;
  typingText: string | null = null;
  badgeSettings: APIBadgeSettings | null = null;
  profileMusic: APIProfileMusic | null = null;
  blocks: APIProfileBlock[] | null = null;
  mobileLayout: APIProfileMobileLayoutEntry[] | null = null;
  updatedAt: Date;

  constructor(profile: APISpaceMemberProfile) {
    this.spaceId = profile.spaceId;
    this.userId = profile.userId;
    this.updatedAt = new Date(profile.updatedAt);
    this.update(profile);

    makeAutoObservable(this, {}, { autoBind: true });
  }

  update(profile: APISpaceMemberProfile) {
    this.backgroundColor = profile.backgroundColor ?? null;
    this.backgroundImage = profile.backgroundImage ?? null;
    this.backgroundImageFit = profile.backgroundImageFit ?? null;
    this.pageFontFamily = profile.pageFontFamily ?? null;
    this.theme = profile.theme ?? null;
    this.displayNameStyle = profile.displayNameStyle ?? null;
    this.typingEmojis = profile.typingEmojis ?? null;
    this.typingEmojiAnimation = profile.typingEmojiAnimation ?? null;
    this.typingText = profile.typingText ?? null;
    this.badgeSettings = profile.badgeSettings ?? null;
    this.profileMusic = profile.profileMusic ?? null;
    this.blocks = profile.blocks ?? null;
    this.mobileLayout = profile.mobileLayout ?? null;
    this.updatedAt = new Date(profile.updatedAt);
    return this;
  }
}
