import type { Snowflake } from "@mutualzz/types";
import {
  type APIBadgeSettings,
  type APIDisplayNameStyle,
  APIEquippedCosmetics,
  APITypingEmojis,
  TypingEmojiAnimation,
  type APIUser,
  type AvatarFormat,
  CDNRoutes,
  ImageFormat,
  type Sizes,
} from "@mutualzz/types";
import { REST } from "@stores/REST.store";
import { makeAutoObservable } from "mobx";
import { BitField, type UserFlags, userFlags } from "@mutualzz/bitfield";

export class User {
  id: Snowflake;
  username: string;
  defaultAvatar: {
    type: number;
    color?: string | null;
  };
  avatar?: string | null = null;
  globalName?: string | null = null;
  pronouns?: string | null = null;
  displayNameStyle?: APIDisplayNameStyle | null = null;
  typingEmojis: APITypingEmojis | null = null;
  typingEmojiAnimation: TypingEmojiAnimation | null = null;
  typingText: string | null = null;
  equippedCosmetics: APIEquippedCosmetics | null = null;
  badgeSettings?: APIBadgeSettings | null = null;
  accentColor: string;
  createdAt: Date;
  updatedAt: Date;
  flags: BitField<UserFlags>;
  viewerCanDm?: boolean;

  raw: APIUser;

  constructor(user: APIUser) {
    this.id = user.id;
    this.username = user.username;
    this.defaultAvatar = user.defaultAvatar;
    this.avatar = user.avatar ?? null;
    this.globalName = user.globalName ?? null;
    this.pronouns = user.pronouns ?? null;
    this.displayNameStyle = user.displayNameStyle ?? null;
    this.typingEmojis = user.typingEmojis ?? null;
    this.typingEmojiAnimation = user.typingEmojiAnimation ?? null;
    this.typingText = user.typingText ?? null;
    this.equippedCosmetics = user.equippedCosmetics ?? null;
    this.badgeSettings = user.badgeSettings ?? null;
    this.accentColor = user.accentColor;
    this.createdAt = new Date(user.createdAt);
    this.updatedAt = new Date(user.updatedAt);

    this.flags = BitField.fromString(userFlags, user.flags.toString());
    this.viewerCanDm = user.viewerCanDm;

    this.raw = user;

    makeAutoObservable(this, {}, { autoBind: true });
  }

  get avatarUrl() {
    return this.constructAvatarUrl(true);
  }

  get displayName() {
    return this.globalName || this.username;
  }

  update(user: APIUser) {
    this.id = user.id;
    this.username = user.username;

    this.defaultAvatar = user.defaultAvatar;
    this.avatar = user.avatar ?? null;
    this.globalName = user.globalName ?? null;
    this.pronouns = user.pronouns ?? null;
    this.displayNameStyle = user.displayNameStyle ?? null;
    this.typingEmojis = user.typingEmojis ?? null;
    this.typingEmojiAnimation = user.typingEmojiAnimation ?? null;
    this.typingText = user.typingText ?? null;
    this.equippedCosmetics = user.equippedCosmetics ?? null;
    this.badgeSettings = user.badgeSettings ?? null;

    this.accentColor = user.accentColor;

    this.createdAt = new Date(user.createdAt);
    this.updatedAt = new Date(user.updatedAt);

    this.flags = BitField.fromString(userFlags, user.flags.toString());
    this.viewerCanDm = user.viewerCanDm;

    this.raw = user;

    return this;
  }

  constructAvatarUrl(
    animated = false,
    version: "dark" | "light" = "light",
    size: Sizes = 128,
    format: AvatarFormat = ImageFormat.WebP,
    hash?: string,
  ) {
    if (!this.avatar)
      return REST.makeCDNUrl(
        CDNRoutes.defaultUserAvatar(
          this.defaultAvatar.type,
          version,
          size,
          format,
        ),
      );

    const isAnimated = animated && this.avatar?.startsWith("a_");

    return REST.makeCDNUrl(
      CDNRoutes.userAvatar(
        this.id,
        hash ?? this.avatar,
        format,
        size,
        animated || isAnimated,
      ),
    );
  }

  toJSON() {
    return this.raw;
  }
}
