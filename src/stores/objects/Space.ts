import type {
  APIExpression,
  APISpaceBan,
  APISpaceLink,
  APISpaceMember,
  APISpaceTrait,
  APITheme,
  Snowflake,
  SpaceIconFormat,
} from "@mutualzz/types";
import {
  type APIChannel,
  type APIInvite,
  type APISpace,
  CDNRoutes,
  DEFAULT_NOTIFICATION_LEVEL,
  ImageFormat,
  type NotificationLevel,
  ReadStateType,
  type Sizes,
} from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import type { User } from "@stores/objects/User";
import { REST } from "@stores/REST.store";
import { SpaceMemberStore } from "@stores/SpaceMember.store";
import { asAcronym } from "@utils/index";
import { makeAutoObservable, observable, type ObservableSet } from "mobx";
import type { Channel } from "./Channel";
import { Invite } from "./Invite";
import { SpaceRoleStore } from "@stores/SpaceRole.store";
import {
  BitField,
  canSpaceUseVanity,
  type SpaceFlags,
  spaceFlags,
} from "@mutualzz/bitfield";
import { Expression } from "@stores/objects/Expression";
import { SpaceBan } from "@stores/objects/SpaceBan";
import {
  type MemberListWindowPayload,
  SpaceMemberWindowStore,
} from "@stores/SpaceMemberWindow.store";

export class Space {
  id: Snowflake;
  name: string;
  description?: string | null = null;
  icon?: string | null = null;
  themeId?: string | null = null;
  vanityCode: string | null = null;
  vanityChannelId: Snowflake | null = null;
  systemChannelId: Snowflake | null = null;
  systemChannelFlags = 0;
  rulesChannelId: Snowflake | null = null;
  verificationLevel = 0;
  rulesScreeningEnabled = false;
  defaultNotificationLevel: NotificationLevel = DEFAULT_NOTIFICATION_LEVEL;
  theme?: APITheme | null = null;
  nsfw = false;
  banner: string | null = null;
  bannerColor: string | null = null;
  inviteBackground: string | null = null;
  guideBanner: string | null = null;
  locale: string | null = null;
  traits: APISpaceTrait[] = [];
  links: APISpaceLink[] = [];
  showLinks = true;
  gameIds: string[] = [];
  createdAt: Date;
  updatedAt: Date;

  flags: BitField<SpaceFlags>;

  invites = observable.map<Snowflake, Invite>();
  bans = observable.map<Snowflake, SpaceBan>();

  members: SpaceMemberStore;
  roles: SpaceRoleStore;
  ownerId: Snowflake;
  memberListWindow: SpaceMemberWindowStore | null = null;
  raw: APISpace;
  expressions = observable.map<Snowflake, Expression>();
  bansLoaded = false;
  bansLoading = false;
  invitesLoaded = false;
  invitesLoading = false;
  private readonly _channels: ObservableSet<string>;

  get nsfwLockedByStaff() {
    return this.nsfw && this.flags.has("NsfwLocked");
  }

  get isNsfwLocked() {
    return this.nsfw && !this.app.settings?.nsfwEnabled;
  }

  constructor(
    private readonly app: AppStore,
    space: APISpace,
  ) {
    this.id = space.id;
    this.name = space.name;
    this.description = space.description;
    this.icon = space.icon;
    this.applyProfileFields(space);
    this.themeId = space.themeId ?? null;
    this.theme = space.theme ?? null;
    this.nsfw = space.nsfw ?? false;

    if (space.theme) this.app.themes.add(space.theme);

    this.members = new SpaceMemberStore(this.app, this);
    this.roles = new SpaceRoleStore(this.app, this);
    this.invites = observable.map();

    this.ownerId = space.ownerId;
    if (space.owner) this._owner = this.app.users.add(space.owner);

    this.createdAt = new Date(space.createdAt);
    this.updatedAt = new Date(space.updatedAt);
    this.vanityCode = space.vanityCode ?? null;
    this.vanityChannelId = space.vanityChannelId ?? null;
    this.systemChannelId = space.systemChannelId ?? null;
    this.systemChannelFlags = space.systemChannelFlags ?? 0;
    this.rulesChannelId = space.rulesChannelId ?? null;
    this.verificationLevel = space.verificationLevel ?? 0;
    this.rulesScreeningEnabled = !!space.rulesScreeningEnabled;
    this.defaultNotificationLevel =
      space.defaultNotificationLevel ?? DEFAULT_NOTIFICATION_LEVEL;

    this.flags = BitField.fromString(spaceFlags, space.flags.toString());

    this._channels = observable.set();

    if ("channels" in space && space.channels) {
      app.channels.addAll(space.channels);
      space.channels.forEach((channel) => this._channels.add(channel.id));
    }

    if ("members" in space && space.members) this.members.addAll(space.members);

    if ("roles" in space && space.roles) this.roles.addAll(space.roles);

    this.raw = space;

    makeAutoObservable(this, {}, { autoBind: true });
  }

  private _owner: User | null = null;

  get owner() {
    return this.app.users.get(this.ownerId) || this._owner;
  }

  get acronym() {
    return asAcronym(this.name);
  }

  get isInLockdown() {
    return this.flags.has("Lockdown");
  }

  get banList() {
    return Array.from(this.bans.values());
  }

  get channels(): Channel[] {
    const spaceChannels = this.app.channels.all.filter((ch) =>
      this._channels.has(ch.id),
    );

    const topLevelChannels = spaceChannels.filter((channel) => !channel.parent);

    return topLevelChannels
      .sort(this.app.channels.compareChannels)
      .flatMap((topLevelChannel) => [
        topLevelChannel,
        ...spaceChannels
          .filter((channel) => channel.parent?.id === topLevelChannel.id)
          .sort(this.app.channels.compareChannels),
      ]);
  }

  get activeVanityCode() {
    return canSpaceUseVanity(this.flags.toBigInt()) ? this.vanityCode : null;
  }

  get vanityLandingChannel(): Channel | undefined {
    const landingChannel: Channel | undefined = this.vanityChannelId
      ? this.app.channels.get(this.vanityChannelId)
      : undefined;
    return landingChannel ?? this.firstNavigableChannel;
  }

  get firstNavigableChannel() {
    return this.channels.find((channel) => channel.isTextChannel);
  }

  get visibleChannels() {
    return this.app.channels.getSpaceVisibleChannels(this.id);
  }

  get iconUrl() {
    if (!this.icon) return null;
    return Space.constructIconUrl(
      this.id,
      this.icon.startsWith("a_"),
      this.icon,
    );
  }

  get bannerUrl() {
    return Space.constructBannerUrl(this.id, this.banner);
  }

  get guideBannerUrl() {
    if (!this.guideBanner) return null;
    return REST.makeCDNUrl(
      CDNRoutes.spaceGuideBanner(
        this.id,
        this.guideBanner,
        ImageFormat.WebP,
        null,
        this.guideBanner.startsWith("a_"),
      ),
    );
  }

  guideResourceUrl(hash: string) {
    return REST.makeCDNUrl(
      CDNRoutes.spaceGuideResource(
        this.id,
        hash,
        ImageFormat.WebP,
        null,
        hash.startsWith("a_"),
      ),
    );
  }
  eventCoverUrl(hash: string) {
    return REST.makeCDNUrl(
      CDNRoutes.spaceEventCover(
        this.id,
        hash,
        ImageFormat.WebP,
        null,
        hash.startsWith("a_"),
      ),
    );
  }

  get inviteBackgroundUrl() {
    return Space.constructInviteBackgroundUrl(this.id, this.inviteBackground);
  }

  get visibleLinks() {
    return this.showLinks ? this.links : [];
  }

  static constructBannerUrl(
    spaceId: Snowflake,
    hash?: string | null,
    size: Sizes = 1024,
  ) {
    if (!hash) return null;
    return REST.makeCDNUrl(
      CDNRoutes.spaceBanner(
        spaceId,
        hash,
        ImageFormat.WebP,
        size,
        hash.startsWith("a_"),
      ),
    );
  }

  static constructInviteBackgroundUrl(
    spaceId: Snowflake,
    hash?: string | null,
  ) {
    if (!hash) return null;
    return REST.makeCDNUrl(
      CDNRoutes.spaceInviteBackground(
        spaceId,
        hash,
        ImageFormat.WebP,
        null,
        hash.startsWith("a_"),
      ),
    );
  }

  private applyProfileFields(space: APISpace) {
    this.banner = space.banner ?? null;
    this.bannerColor = space.bannerColor ?? null;
    this.inviteBackground = space.inviteBackground ?? null;
    this.guideBanner = space.guideBanner ?? null;
    this.locale = space.locale ?? null;
    this.traits = space.traits ?? [];
    this.links = space.links ?? [];
    this.showLinks = space.showLinks ?? true;
    this.gameIds = space.gameIds ?? [];
  }

  get inviteList() {
    return Array.from(this.invites.values());
  }

  static constructIconUrl(
    spaceId: Snowflake,
    animated = false,
    hash?: string | null,
    size: Sizes = 128,
    format: SpaceIconFormat = ImageFormat.WebP,
  ) {
    if (!hash) return null;
    return REST.makeCDNUrl(
      CDNRoutes.spaceIcon(spaceId, hash, format, size, animated),
    );
  }

  async markAsRead() {
    const payload = this.channels
      .map((channel) => {
        const lastMessage = channel.lastMessage;
        if (!lastMessage || "status" in lastMessage) return null;

        return {
          channelId: channel.id,
          lastMessageId: lastMessage.id,
          type: ReadStateType.Messages,
        };
      })
      .filter((p) => !!p);

    if (!payload.length) return;

    for (const { channelId, lastMessageId } of payload) {
      this.app.readStates.updateLocal(channelId, lastMessageId);
    }

    await this.app.readStates.ackBulk(payload);
  }

  hasUnread() {
    return this.channels.some((channel) => {
      if (this.app.channelFollows.isHidden(this.id, channel)) return false;
      const state = this.app.readStates.get(channel.id);
      return state?.isUnread;
    });
  }

  async fetchBans(force = false) {
    if (this.bansLoaded && !force) return this.banList;

    this.bansLoading = true;
    const result = await this.app.rest.get<APISpaceBan[]>(
      `/spaces/${this.id}/bans`,
    );

    if (result) {
      this.bans.clear();
      for (const ban of result) {
        this.bans.set(ban.userId, new SpaceBan(this.app, ban));
      }
      this.bansLoaded = true;
    }

    this.bansLoading = false;
    return this.banList;
  }

  async fetchInvites(force = false) {
    if (this.invitesLoaded && !force) return this.inviteList;

    this.invitesLoading = true;
    const result = await this.app.rest.get<APIInvite[]>(
      `/spaces/${this.id}/invites`,
    );

    if (result) {
      this.invites.clear();
      for (const invite of result) {
        this.invites.set(invite.code, new Invite(this.app, invite));
      }
      this.invitesLoaded = true;
    }

    this.invitesLoading = false;
    return this.inviteList;
  }

  addBan(data: APISpaceBan) {
    this.bans.set(data.userId, new SpaceBan(this.app, data));
  }

  removeBan(userId: Snowflake) {
    this.bans.delete(userId);
  }

  isBanned(userId: Snowflake) {
    return this.bans.has(userId);
  }

  applyMemberListWindow(payload: MemberListWindowPayload) {
    this.memberListWindow ??= new SpaceMemberWindowStore(this.app, this);
    this.memberListWindow.apply(payload);
  }

  clearMemberListWindow() {
    this.memberListWindow = null;
  }

  sweepMembers() {
    const keepUserIds = new Set<Snowflake>([this.ownerId]);

    for (const row of this.memberListWindow?.rows ?? [])
      if (row?.type === "member") keepUserIds.add(row.member.userId);

    for (const channel of this.channels)
      for (const message of channel.messages.all)
        keepUserIds.add(message.authorId);

    for (const voiceState of this.app.voiceStates.all)
      if (voiceState.spaceId === this.id) keepUserIds.add(voiceState.userId);

    this.members.sweep(keepUserIds);
  }

  leave() {
    return this.app.rest.delete<APISpaceMember>(
      `/spaces/${this.id}/members/@me`,
    );
  }

  sortPosition(channels: Channel[]) {
    return channels.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  }

  update(space: APISpace) {
    this.id = space.id;
    this.name = space.name;
    this.description = space.description;
    this.icon = space.icon;
    this.applyProfileFields(space);
    this.themeId = space.themeId ?? null;
    this.theme = space.theme ?? null;
    this.nsfw = space.nsfw ?? false;

    if (space.theme) this.app.themes.add(space.theme);

    this.ownerId = space.ownerId;
    if (space.owner) this._owner = this.app.users.add(space.owner);

    this.createdAt = new Date(space.createdAt);
    this.updatedAt = new Date(space.updatedAt);
    this.vanityCode = space.vanityCode ?? null;
    this.vanityChannelId = space.vanityChannelId ?? null;
    this.systemChannelId = space.systemChannelId ?? null;
    this.systemChannelFlags = space.systemChannelFlags ?? 0;
    this.rulesChannelId = space.rulesChannelId ?? null;
    this.verificationLevel = space.verificationLevel ?? 0;
    this.rulesScreeningEnabled = !!space.rulesScreeningEnabled;
    this.defaultNotificationLevel =
      space.defaultNotificationLevel ?? DEFAULT_NOTIFICATION_LEVEL;

    this.flags = BitField.fromString(spaceFlags, space.flags.toString());

    if ("channels" in space && space.channels) {
      this.app.channels.addAll(space.channels);
      this._channels.clear();
      space.channels.forEach((ch) => this._channels.add(ch.id));
    }

    if ("members" in space && space.members) this.members.addAll(space.members);
    if ("roles" in space && space.roles) this.roles.addAll(space.roles);

    this.raw = space;
  }

  createInvite(channelId?: string | null) {
    const active = this.app.channels.active;
    const activeInSpace = active?.spaceId === this.id ? active.id : null;

    return this.app.rest.post<APIInvite>(`/spaces/${this.id}/invites`, {
      channelId: channelId || activeInSpace || this.firstNavigableChannel?.id,
    });
  }

  deleteAll() {
    if (this.invites.size === 0) return;
    this.invites.clear();
    return this.app.rest.delete<{ spaceId: string }>(
      `/spaces/${this.id}/invites`,
    );
  }

  delete() {
    return this.app.rest.delete<{ id: string }>(`/spaces/${this.id}`);
  }

  addInvite(invite: APIInvite | Invite) {
    // this.app.invites.add(invite); // TODO: Add to global store? idk yet
    const newInvite =
      invite instanceof Invite ? invite : new Invite(this.app, invite);
    this.invites.set(invite.code, newInvite);
    return newInvite;
  }

  addInvites(invites: (APIInvite | Invite)[]) {
    invites.forEach((invite) => this.addInvite(invite));
  }

  addExpression(expression: APIExpression) {
    const newExpression = new Expression(this.app, expression);
    this.expressions.set(expression.id, newExpression);
    return newExpression;
  }

  updateExpression(expression: APIExpression) {
    this.expressions.get(expression.id)?.update(expression);
  }

  removeExpression(expressionId: Snowflake) {
    this.expressions.delete(expressionId);
  }

  updateInvite(invite: APIInvite) {
    this.invites.get(invite.code)?.update(invite);
  }

  removeInvite(code: string) {
    this.invites.delete(code);
  }

  addChannel(channel: APIChannel) {
    const newChannel = this.app.channels.add(channel);
    this._channels.add(channel.id);
    return newChannel;
  }

  removeChannel(channelId: Snowflake) {
    this._channels.delete(channelId);
    this.app.channels.remove(channelId);
  }

  updateChannel(channel: APIChannel) {
    this.app.channels.update(channel);
  }
}
