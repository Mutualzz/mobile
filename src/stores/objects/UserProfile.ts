import type {
  APIProfileMobileLayoutEntry,
  APIProfileBlock,
  APIBadgeSettings,
  APIDisplayNameStyle,
  APITypingEmojis,
  TypingEmojiAnimation,
  APIProfileMusic,
  APIProfileTheme,
  APIUserProfile,
  AvatarFormat,
  ProfileBackgroundImageFit,
  Sizes,
} from "@mutualzz/types";
import { CDNRoutes, ImageFormat } from "@mutualzz/types";
import { REST } from "@stores/REST.store";
import { makeAutoObservable } from "mobx";

export class UserProfile {
  userId: string;
  configured: boolean;
  backgroundColor?: string | null;
  backgroundImage?: string | null;
  backgroundImageFit?: ProfileBackgroundImageFit | null;
  banner?: string | null;
  bio?: string | null;
  pronouns?: string | null;
  pageFontFamily?: string | null;
  theme?: APIProfileTheme | null;
  displayNameStyle?: APIDisplayNameStyle | null;
  typingEmojis: APITypingEmojis | null = null;
  typingEmojiAnimation: TypingEmojiAnimation | null = null;
  typingText: string | null = null;
  badgeSettings?: APIBadgeSettings | null;
  profileMusic?: APIProfileMusic | null;
  blocks: APIProfileBlock[];
  mobileLayout: APIProfileMobileLayoutEntry[];
  updatedAt: Date;

  constructor(profile: APIUserProfile) {
    this.userId = profile.userId;
    this.configured = profile.configured;
    this.backgroundColor = profile.backgroundColor ?? null;
    this.backgroundImage = profile.backgroundImage ?? null;
    this.backgroundImageFit = profile.backgroundImageFit ?? null;
    this.banner = profile.banner ?? null;
    this.bio = profile.bio ?? null;
    this.pronouns = profile.pronouns ?? null;
    this.pageFontFamily = profile.pageFontFamily ?? null;
    this.theme = profile.theme ?? null;
    this.displayNameStyle = profile.displayNameStyle ?? null;
    this.typingEmojis = profile.typingEmojis ?? null;
    this.typingEmojiAnimation = profile.typingEmojiAnimation ?? null;
    this.typingText = profile.typingText ?? null;
    this.badgeSettings = profile.badgeSettings ?? null;
    this.profileMusic = profile.profileMusic ?? null;
    this.blocks = profile.blocks ?? [];
    this.mobileLayout = profile.mobileLayout ?? [];
    this.updatedAt = new Date(profile.updatedAt);

    makeAutoObservable(this, {}, { autoBind: true });
  }

  update(profile: APIUserProfile) {
    this.configured = profile.configured;
    this.backgroundColor = profile.backgroundColor ?? null;
    this.backgroundImage = profile.backgroundImage ?? null;
    this.backgroundImageFit = profile.backgroundImageFit ?? null;
    this.banner = profile.banner ?? null;
    this.bio = profile.bio ?? null;
    this.pronouns = profile.pronouns ?? null;
    this.pageFontFamily = profile.pageFontFamily ?? null;
    this.theme = profile.theme ?? null;
    this.displayNameStyle = profile.displayNameStyle ?? null;
    this.typingEmojis = profile.typingEmojis ?? null;
    this.typingEmojiAnimation = profile.typingEmojiAnimation ?? null;
    this.typingText = profile.typingText ?? null;
    this.badgeSettings = profile.badgeSettings ?? null;
    this.profileMusic = profile.profileMusic ?? null;
    this.blocks = profile.blocks ?? [];
    this.mobileLayout = profile.mobileLayout ?? [];
    this.updatedAt = new Date(profile.updatedAt);
    return this;
  }

  constructBannerUrl(
    format: AvatarFormat = ImageFormat.WebP,
    size: Sizes = 512,
    animated = false,
  ) {
    return this.constructBannerUrlFrom(this.banner, format, size, animated);
  }

  constructBannerUrlFrom(
    source: string | null | undefined,
    format: AvatarFormat = ImageFormat.WebP,
    size: Sizes = 512,
    animated?: boolean,
  ) {
    if (!source) return null;
    if (source.startsWith("http")) return source;
    const isAnimated = animated ?? source.startsWith("a_");
    return REST.makeCDNUrl(
      CDNRoutes.profileBanner(this.userId, source, format, size, isAnimated),
    );
  }

  constructBackgroundUrl(
    format: AvatarFormat = ImageFormat.WebP,
    size: Sizes = 1024,
    animated = false,
  ) {
    return this.constructBackgroundUrlFrom(
      this.backgroundImage,
      format,
      size,
      animated,
    );
  }

  constructBackgroundUrlFrom(
    source: string | null | undefined,
    format: AvatarFormat = ImageFormat.WebP,
    size: Sizes = 1024,
    animated?: boolean,
  ) {
    if (!source) return null;
    if (source.startsWith("http")) return source;
    const isAnimated = animated ?? source.startsWith("a_");
    return REST.makeCDNUrl(
      CDNRoutes.profileBackground(
        this.userId,
        source,
        format,
        size,
        isAnimated,
      ),
    );
  }

  constructBlockImageUrl(
    source: string | null | undefined,
    format: AvatarFormat = ImageFormat.WebP,
    size: Sizes = 512,
    animated?: boolean,
  ) {
    if (!source) return null;
    if (source.startsWith("http")) return source;
    const isAnimated = animated ?? source.startsWith("a_");
    return REST.makeCDNUrl(
      CDNRoutes.profileImage(this.userId, source, format, size, isAnimated),
    );
  }

  constructBlockImageSourceUrl(source: string | null | undefined) {
    if (!source) return null;
    if (source.startsWith("http")) return source;
    if (source.startsWith("a_")) return null;
    return REST.makeCDNUrl(
      CDNRoutes.profileImage(this.userId, source, ImageFormat.PNG, 1024),
    );
  }

  constructProfileMusicAudioUrl(hash: string) {
    return REST.makeCDNUrl(CDNRoutes.profileMusic(this.userId, hash));
  }
}
