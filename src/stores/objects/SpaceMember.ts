import {
  type APIDisplayNameStyle,
  type APIEquippedCosmetics,
  type APITypingEmojis,
  type TypingEmojiAnimation,
  type APISpaceMember,
  CDNRoutes,
  ImageFormat,
  type Sizes,
  type Snowflake,
} from "@mutualzz/types";
import { REST } from "@stores/REST.store";
import type { AppStore } from "@stores/App.store";
import { makeAutoObservable, observable } from "mobx";
import { type Role } from "./Role";
import type { Channel } from "./Channel";
import {
  ALL_BITS,
  applyTimeoutBits,
  applyVerificationBits,
  BitField,
  getRulesScreeningBlock,
  getVerificationBlock,
  isTimedOut,
  isVerificationExempt,
  memberFlags,
  type MemberFlags,
  type MinecraftPermission,
  type PermissionFlag,
  permissionFlags,
  type PermissionFlags,
  resolveBaseBits,
  resolveEffectiveChannelBits,
  timeoutEndsAt,
  type VerificationBlock,
} from "@mutualzz/bitfield";
import type { User } from "@stores/objects/User";
import i18n from "../../i18n";

const MAX_TIMER_DELAY_MS = 2_147_483_647;

export class SpaceMember {
  id: Snowflake;

  spaceId: Snowflake;

  userId: Snowflake;
  flags: BitField<MemberFlags>;
  nickname?: string | null;
  displayNameStyle: APIDisplayNameStyle | null = null;
  typingEmojis: APITypingEmojis | null = null;
  typingEmojiAnimation: TypingEmojiAnimation | null = null;
  typingText: string | null = null;
  equippedCosmetics: APIEquippedCosmetics | null = null;
  avatar?: string | null;
  banner?: string | null;
  bio?: string | null;
  pronouns?: string | null;
  timeoutUntil: Date | null = null;
  roles = observable.set<string>();
  joinedAt: Date;
  updatedAt: Date;
  private channelPermCache = new Map<string, bigint>();
  private channelPermVersion = 0;
  private timeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private verificationTimer: ReturnType<typeof setTimeout> | null = null;
  private verificationTimerEndsAt: number | null = null;
  private channelPermVerificationKey = "";

  constructor(
    private readonly app: AppStore,
    member: APISpaceMember,
  ) {
    this.id = member.userId;

    this.spaceId = member.spaceId;
    this.userId = member.userId;

    this.roles.add(member.spaceId); // @everyone

    if (member.roles && Array.isArray(member.roles)) {
      for (const mr of member.roles) this.roles.add(mr.roleId);
    }

    this.flags = BitField.fromString(memberFlags, member.flags.toString());

    this.nickname = member.nickname;
    this.displayNameStyle = member.displayNameStyle ?? null;
    this.typingEmojis = member.typingEmojis ?? null;
    this.typingEmojiAnimation = member.typingEmojiAnimation ?? null;
    this.typingText = member.typingText ?? null;
    this.equippedCosmetics = member.equippedCosmetics ?? null;
    this.avatar = member.avatar;
    this.banner = member.banner;
    this.bio = member.bio ?? null;
    this.pronouns = member.pronouns ?? null;
    this.timeoutUntil = member.timeoutUntil
      ? new Date(member.timeoutUntil)
      : null;

    this.joinedAt = new Date(member.joinedAt);
    this.updatedAt = new Date(member.updatedAt);

    if (member.user) {
      const existing = this.app.users.get(member.userId);
      if (existing) {
        this._user = existing;
      } else this._user = this.app.users.add(member.user);
    }

    makeAutoObservable<
      this,
      | "channelPermCache"
      | "timeoutTimer"
      | "verificationTimer"
      | "verificationTimerEndsAt"
      | "channelPermVerificationKey"
      | "scheduleVerificationEnd"
    >(
      this,
      {
        channelPermCache: false,
        timeoutTimer: false,
        verificationTimer: false,
        verificationTimerEndsAt: false,
        channelPermVerificationKey: false,
        scheduleVerificationEnd: false,
      },
      { autoBind: true },
    );

    this.scheduleTimeoutEnd();
  }

  get isTimedOut() {
    void this.channelPermVersion;
    return isTimedOut(this.timeoutUntil);
  }

  private scheduleTimeoutEnd() {
    if (this.timeoutTimer) clearTimeout(this.timeoutTimer);
    this.timeoutTimer = null;

    const endsAt = timeoutEndsAt(this.timeoutUntil);
    if (endsAt == null) return;
    const remaining = endsAt - Date.now();
    if (remaining <= 0) return;

    this.timeoutTimer = setTimeout(
      () => {
        this.timeoutTimer = null;
        if (isTimedOut(this.timeoutUntil)) this.scheduleTimeoutEnd();
        else this.invalidateChannelPermCache();
      },
      Math.min(remaining + 1, MAX_TIMER_DELAY_MS),
    );
  }

  get hasPendingRules() {
    void this.channelPermVersion;
    const space = this.space;
    if (!space || space.ownerId === this.userId) return false;
    return !!getRulesScreeningBlock({
      screeningEnabled: space.rulesScreeningEnabled,
      memberFlags: this.flags.bits,
      bits: this.roleBits,
    });
  }

  get showsPendingRulesBadge(): boolean {
    if (!this.hasPendingRules) return false;
    const viewer = this.space?.members.me;
    return !!viewer?.hasAnyPermission(["ManageSpace", "KickMembers"]);
  }

  get verificationBlock(): VerificationBlock | null {
    void this.channelPermVersion;
    const space = this.space;
    const account = this.app.account;
    if (!space || !account || account.id !== this.userId) return null;
    if (space.ownerId === this.userId) return null;

    const rulesBlock = getRulesScreeningBlock({
      screeningEnabled: space.rulesScreeningEnabled,
      memberFlags: this.flags.bits,
      bits: this.roleBits,
    });
    if (rulesBlock) return rulesBlock;

    if (!space.verificationLevel) return null;
    if (isVerificationExempt(this.roleBits, this.roles.size - 1)) return null;

    const block = getVerificationBlock({
      level: space.verificationLevel,
      emailVerified: account.flags.has("Verified"),
      accountCreatedAt: account.createdAt,
      joinedAt: this.joinedAt,
    });
    this.scheduleVerificationEnd(block?.endsAt ?? null);
    return block;
  }

  private scheduleVerificationEnd(endsAt: number | null) {
    if (endsAt === this.verificationTimerEndsAt) return;
    if (this.verificationTimer) clearTimeout(this.verificationTimer);
    this.verificationTimer = null;
    this.verificationTimerEndsAt = endsAt;
    if (endsAt == null) return;

    const remaining = endsAt - Date.now();
    if (remaining <= 0) return;
    this.verificationTimer = setTimeout(
      () => {
        this.verificationTimer = null;
        this.verificationTimerEndsAt = null;
        this.invalidateChannelPermCache();
      },
      Math.min(remaining + 1, MAX_TIMER_DELAY_MS),
    );
  }

  private _user?: User | null;

  get user() {
    return this.app.users.get(this.userId) ?? this._user;
  }

  get displayName() {
    return (
      this.nickname ??
      this.user?.displayName ??
      i18n.t("deletedUser", { ns: "chat" })
    );
  }

  get space() {
    return this.app.spaces.get(this.spaceId);
  }

  get highestRole() {
    return this.pickHighestRole(() => true);
  }

  get iconRole() {
    return this.pickHighestRole((role) => role.hasIcon);
  }

  private pickHighestRole(matches: (role: Role) => boolean) {
    const space = this.space;
    if (!space) return null;

    let highest: Role | null = null;
    const everyoneId = space.id;

    for (const rid of this.roles) {
      if (rid === everyoneId) continue;

      const role = space.roles.get(rid);
      if (!role || !matches(role)) continue;

      if (!highest) {
        highest = role;
        continue;
      }

      if (role.position > highest.position) highest = role;
      else if (
        role.position === highest.position &&
        BigInt(role.id) > BigInt(highest.id)
      )
        highest = role;
    }

    return highest;
  }

  get memberRoleIds(): string[] {
    return Array.from(this.roles);
  }

  private get roleBits(): bigint {
    const space = this.space;
    if (!space) return 0n;

    if (space.ownerId === this.userId) return ALL_BITS;

    if (space.roles.all.length === 0) return 0n;

    const roles = space.roles.all.map((r) => ({
      id: r.id,
      allow: r.allow.bits,
      deny: r.deny.bits,
    }));

    return resolveBaseBits(space.id, roles, this.memberRoleIds);
  }

  get baseBits(): bigint {
    const space = this.space;
    if (!space) return 0n;
    if (space.ownerId === this.userId) return ALL_BITS;

    void this.channelPermVersion;
    return applyVerificationBits(
      applyTimeoutBits(this.roleBits, this.timeoutUntil),
      this.verificationBlock,
    );
  }

  get basePermissions(): BitField<PermissionFlags> {
    const bits = this.baseBits;

    if (
      (bits & permissionFlags.Administrator) ===
      permissionFlags.Administrator
    )
      return BitField.fromBits(permissionFlags, ALL_BITS);

    return BitField.fromBits(permissionFlags, bits);
  }

  get resolvedRoles(): Role[] {
    const space = this.space;
    if (!space) return [];
    return Array.from(this.roles)
      .map((id) => space.roles.get(id))
      .filter(Boolean) as Role[];
  }

  constructAvatarUrl(animated = false, size: Sizes = 128) {
    if (!this.avatar) return null;
    const isAnimated = animated && this.avatar.startsWith("a_");
    return REST.makeCDNUrl(
      CDNRoutes.profileImage(
        this.userId,
        this.avatar,
        isAnimated ? ImageFormat.GIF : ImageFormat.WebP,
        size,
        isAnimated,
      ),
    );
  }

  constructBannerUrl(animated = true) {
    if (!this.banner) return null;
    const isAnimated = animated && this.banner.startsWith("a_");
    return REST.makeCDNUrl(
      CDNRoutes.profileBanner(
        this.userId,
        this.banner,
        isAnimated ? ImageFormat.GIF : ImageFormat.WebP,
        512,
        isAnimated,
      ),
    );
  }

  get voiceState() {
    return this.app.voiceStates.get(this.userId);
  }

  update(member: APISpaceMember) {
    const uid = member.userId ?? this.userId;

    this.userId = uid;
    this.id = uid;

    this.spaceId = member.spaceId ?? this.spaceId;

    this.nickname = member.nickname ?? null;
    this.displayNameStyle = member.displayNameStyle ?? null;
    this.typingEmojis = member.typingEmojis ?? null;
    this.typingEmojiAnimation = member.typingEmojiAnimation ?? null;
    this.typingText = member.typingText ?? null;
    this.equippedCosmetics = member.equippedCosmetics ?? null;
    this.avatar = member.avatar ?? null;
    this.banner = member.banner ?? null;
    this.bio = member.bio ?? null;
    this.pronouns = member.pronouns ?? null;
    this.timeoutUntil = member.timeoutUntil
      ? new Date(member.timeoutUntil)
      : null;
    this.scheduleTimeoutEnd();

    this.flags = BitField.fromString(memberFlags, member.flags.toString());

    this.joinedAt = new Date(member.joinedAt);
    this.updatedAt = new Date(member.updatedAt);

    if (this.space && Array.isArray(member.roles)) {
      this.roles.clear();
      this.roles.add(this.space.id);
      for (const memberRole of member.roles) this.roles.add(memberRole.roleId);
    }

    if (member.user) {
      const existing = this.app.users.get(member.userId ?? this.userId);
      if (existing) this._user = existing.update(member.user);
      else this._user = this.app.users.add(member.user);
    }

    this.invalidateChannelPermCache();

    return this;
  }

  markOnboardingCompleted(rulesAccepted: boolean) {
    this.flags = BitField.fromBits(
      memberFlags,
      (this.flags.bits | memberFlags.OnboardingCompleted) &
        ~(rulesAccepted ? memberFlags.PendingRules : 0n),
    );
    this.invalidateChannelPermCache();
  }

  markRulesAccepted() {
    this.flags = BitField.fromBits(
      memberFlags,
      this.flags.bits & ~memberFlags.PendingRules,
    );
    this.invalidateChannelPermCache();
  }

  invalidateChannelPermCache() {
    this.channelPermCache.clear();
    this.channelPermVersion += 1;
  }

  hasPermission(flag: PermissionFlag, channel?: Channel | null) {
    if (!channel) return this.basePermissions.has(flag);

    const permissions = this.resolveChannelPermissions(channel);

    if (!permissions.has("ViewChannel")) return false;

    return permissions.has(flag);
  }

  hasAllPermissions(flags: PermissionFlag[], channel?: Channel) {
    if (channel) {
      const channelPerms = this.resolveChannelPermissions(channel);
      return flags.every((flag) => channelPerms.has(flag));
    }
    return flags.every((flag) => this.basePermissions.has(flag));
  }

  hasAnyPermission(flags: PermissionFlag[], channel?: Channel) {
    if (channel) {
      const channelPerms = this.resolveChannelPermissions(channel);
      return flags.some((flag) => channelPerms.has(flag));
    }
    return flags.some((flag) => this.basePermissions.has(flag));
  }

  resolveChannelPermissions(channel: Channel): BitField<PermissionFlags> {
    const space = this.space;
    if (!space) return BitField.fromString(permissionFlags, "0");

    if (space.roles.all.length === 0)
      return BitField.fromBits(permissionFlags, 0n);

    void this.channelPermVersion;
    const verificationBlock = this.verificationBlock;
    const verificationKey = verificationBlock
      ? `${verificationBlock.reason}:${verificationBlock.endsAt ?? ""}`
      : "";
    if (verificationKey !== this.channelPermVerificationKey) {
      this.channelPermCache.clear();
      this.channelPermVerificationKey = verificationKey;
    }
    const cached = this.channelPermCache.get(channel.id);
    if (cached != null) return BitField.fromBits(permissionFlags, cached);

    if (channel.isThread) {
      const parent = channel.parent;
      if (!parent) return BitField.fromBits(permissionFlags, 0n);
      const parentBits = this.resolveChannelPermissions(parent).bits;
      let threadBits =
        (parentBits & permissionFlags.SendMessagesInThreads) ===
        permissionFlags.SendMessagesInThreads
          ? parentBits | permissionFlags.SendMessages
          : parentBits & ~permissionFlags.SendMessages;
      if (
        channel.isPrivateThread &&
        !channel.threadJoined &&
        (threadBits & permissionFlags.ManageThreads) !==
          permissionFlags.ManageThreads
      )
        threadBits &= ~(
          permissionFlags.ViewChannel |
          permissionFlags.SendMessages |
          permissionFlags.ReadMessageHistory
        );
      this.channelPermCache.set(channel.id, threadBits);
      return BitField.fromBits(permissionFlags, threadBits);
    }

    const baseBits = this.baseBits;

    // Admin shortcut
    if (
      (baseBits & permissionFlags.Administrator) ===
      permissionFlags.Administrator
    ) {
      const bits = ALL_BITS;
      this.channelPermCache.set(channel.id, bits);
      return BitField.fromBits(permissionFlags, bits);
    }

    const parent = channel.parent;

    const parentOverwrites = parent
      ? parent.overwrites.map((o) => ({
          roleId: o.roleId ?? null,
          userId: o.userId ?? null,
          allow: o.allow.bits,
          deny: o.deny.bits,
        }))
      : null;

    const channelOverwrites = channel.overwrites.map((o) => ({
      roleId: o.roleId ?? null,
      userId: o.userId ?? null,
      allow: o.allow.bits,
      deny: o.deny.bits,
    }));

    const effectiveBits = applyVerificationBits(
      applyTimeoutBits(
        resolveEffectiveChannelBits({
          baseBits,
          userId: this.userId,
          everyoneRoleId: space.id,
          memberRoleIds: this.memberRoleIds,
          parentOverwrites,
          channelOverwrites,
        }),
        this.timeoutUntil,
      ),
      verificationBlock,
    );

    this.channelPermCache.set(channel.id, effectiveBits);
    return BitField.fromBits(permissionFlags, effectiveBits);
  }

  canViewChannel(channel: Channel) {
    return this.resolveChannelPermissions(channel).has("ViewChannel");
  }

  canManageChannel(channel: Channel) {
    return this.resolveChannelPermissions(channel).has("ManageChannels");
  }

  canInviteToChannel(channel: Channel) {
    return this.resolveChannelPermissions(channel).has("CreateInvites");
  }

  canManageThreads(channel: Channel) {
    return this.resolveChannelPermissions(channel).has("ManageThreads");
  }

  canAddThreadMembers(thread: Channel) {
    if (!thread.isPrivateThread) return false;
    const permissions = this.resolveChannelPermissions(thread);
    if (!permissions.has("ViewChannel") || !permissions.has("SendMessages"))
      return false;
    if (permissions.has("ManageThreads")) return true;
    return (
      thread.threadJoined &&
      !thread.threadLocked &&
      (thread.thread?.invitable ?? false)
    );
  }

  canCreateThread(channel: Channel, isPrivate = false) {
    const permissions = this.resolveChannelPermissions(channel);
    return (
      permissions.has("ViewChannel") &&
      permissions.has(
        isPrivate ? "CreatePrivateThreads" : "CreatePublicThreads",
      )
    );
  }

  canBypassSlowmode(channel: Channel) {
    return this.resolveChannelPermissions(channel).has("BypassSlowmode");
  }

  canUseBotCommands(channel: Channel) {
    const permissions = this.resolveChannelPermissions(channel);
    return (
      permissions.has("ViewChannel") &&
      permissions.has("UseApplicationCommands")
    );
  }

  canSendMessages(channel?: Channel | null) {
    if (!channel) return false;
    const permissions = this.resolveChannelPermissions(channel);
    return permissions.has("ViewChannel") && permissions.has("SendMessages");
  }

  canConnectToVoice(channel: Channel) {
    const permissions = this.resolveChannelPermissions(channel);
    return this.canViewChannel(channel) && permissions.has("Connect");
  }

  canSpeakInVoice(channel: Channel) {
    return (
      this.canConnectToVoice(channel) &&
      this.resolveChannelPermissions(channel).has("Speak")
    );
  }

  canUseVad(channel?: Channel | null) {
    if (!channel) return this.basePermissions.has("UseVAD");
    return this.hasPermission("UseVAD", channel);
  }

  canAttachFiles(channel?: Channel | null) {
    if (!channel) return false;
    return (
      this.canSendMessages(channel) &&
      this.resolveChannelPermissions(channel).has("AttachFiles")
    );
  }

  compareRoleHierarchy(other: SpaceMember): number {
    // returns: 1 if this > other, 0 tie, -1 if this < other
    const a = this.highestRole;
    const b = other.highestRole;

    if (!a && !b) return 0;
    if (a && !b) return 1;
    if (!a && b) return -1;

    // both exist
    if (a!.position !== b!.position) return a!.position > b!.position ? 1 : -1;

    const aid = BigInt(a!.id);
    const bid = BigInt(b!.id);
    if (aid === bid) return 0;
    return aid > bid ? 1 : -1;
  }

  canManageMember(target: SpaceMember, permission: PermissionFlag): boolean {
    const space = this.space;
    if (!space) return false;

    if (!this.hasPermission(permission)) return false;

    const actorIsOwner = space.ownerId === this.userId;
    if (actorIsOwner) return true;

    const targetIsOwner = space.ownerId === target.userId;
    if (targetIsOwner) return false;

    return this.compareRoleHierarchy(target) === 1;
  }

  hasMinecraftPermission(permission: MinecraftPermission): boolean {
    return this.hasAnyPermission(["ManageSpace", permission]);
  }

  canActOnMinecraftPlayer(
    permission: MinecraftPermission,
    linkedUserId?: string | null,
  ): boolean {
    const space = this.space;
    if (!space || !this.hasMinecraftPermission(permission)) return false;
    if (!linkedUserId || linkedUserId === this.userId) return true;
    if (space.ownerId === this.userId) return true;
    if (space.ownerId === linkedUserId) return false;
    if (this.basePermissions.has("Administrator")) return true;

    const target = space.members.get(linkedUserId);
    if (!target) return true;
    return (
      (this.highestRole?.position ?? -1) > (target.highestRole?.position ?? -1)
    );
  }

  canTimeOutMember(target: SpaceMember): boolean {
    const space = this.space;
    if (!space) return false;
    if (target.userId === this.userId) return false;
    if (target.userId === space.ownerId) return false;
    if (target.basePermissions.has("Administrator")) return false;
    if (!this.hasPermission("ModerateMembers")) return false;
    if (space.ownerId === this.userId) return true;
    if (this.basePermissions.has("Administrator")) return true;
    return this.compareRoleHierarchy(target) === 1;
  }

  async updateTimeout(timeoutUntil: Date | null, reason?: string | null) {
    const trimmedReason = reason?.trim();
    return this.app.rest.patch(
      `/spaces/${this.spaceId}/members/${this.userId}/timeout`,
      { timeoutUntil: timeoutUntil?.toISOString() ?? null },
      {},
      trimmedReason
        ? { "X-Audit-Log-Reason": encodeURIComponent(trimmedReason) }
        : {},
    );
  }

  async addRole(role: Role) {
    const rid = role.id;
    this.roles.add(rid);
    this.invalidateChannelPermCache();

    try {
      return await this.app.rest.put(
        `/spaces/${this.spaceId}/members/${this.userId}/roles/${role.id}`,
      );
    } catch (e) {
      this.roles.delete(rid);
      this.invalidateChannelPermCache();
      throw e;
    }
  }

  async removeRole(role: Role) {
    const rid = role.id;
    this.roles.delete(rid);
    this.invalidateChannelPermCache();

    try {
      return await this.app.rest.delete(
        `/spaces/${this.spaceId}/members/${this.userId}/roles/${role.id}`,
      );
    } catch (e) {
      this.roles.add(rid);
      this.invalidateChannelPermCache();
      throw e;
    }
  }
}
