import { REST } from "@stores/REST.store";
import {
  type APIDisplayNameStyle,
  type APIRole,
  type APIRoleStyle,
  CDNRoutes,
  type ChannelIconFormat,
  ImageFormat,
  type Sizes,
  type Snowflake,
} from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import type { Space } from "./Space";
import {
  BitField,
  permissionFlags,
  type PermissionFlags,
  roleFlags,
  type RoleFlags,
} from "@mutualzz/bitfield";
import { makeAutoObservable } from "mobx";

export class Role {
  id: Snowflake;
  name: string;
  spaceId: Snowflake;
  color: string;
  icon: string | null;
  unicodeEmoji: string | null;
  style: APIRoleStyle | null;
  allow: BitField<PermissionFlags>;
  deny: BitField<PermissionFlags>;
  position: number;
  hoist: boolean;
  flags: BitField<RoleFlags>;
  mentionable: boolean;
  botUserId: Snowflake | null;
  createdAt: Date;
  updatedAt: Date;
  raw: APIRole;

  constructor(
    private readonly app: AppStore,
    data: APIRole,
  ) {
    this.id = data.id;
    this.name = data.name;
    this.spaceId = data.spaceId;
    if (data.space) this._space = this.app.spaces.add(data.space);

    this.color = data.color;
    this.icon = data.icon ?? null;
    this.unicodeEmoji = data.unicodeEmoji ?? null;
    this.style = data.style ?? null;

    // Support both old "permissions" field and new "allow" field
    const allowVal = data.allow ?? 0n;
    this.allow = BitField.fromString(permissionFlags, allowVal.toString());
    this.deny = BitField.fromString(
      permissionFlags,
      (data.deny ?? 0n).toString(),
    );

    this.position = data.position;
    this.hoist = data.hoist;
    this.flags = BitField.fromString(roleFlags, data.flags.toString());
    this.mentionable = data.mentionable;
    this.botUserId = data.botUserId ? String(data.botUserId) : null;

    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);

    this.raw = data;

    makeAutoObservable(this, {}, { autoBind: true });
  }

  _space?: Space | null;

  get space() {
    return this.app.spaces.get(this.spaceId) || this._space;
  }

  get isEveryone() {
    return this.flags.has("Everyone");
  }

  get nameStyle(): APIDisplayNameStyle {
    return {
      color: this.style?.gradient ?? this.color,
      effect: this.style?.effect ?? null,
      effectColor: this.style?.effectColor ?? null,
    };
  }

  get overridesMemberStyle() {
    return !!this.style?.override;
  }

  get iconUrl() {
    return Role.constructIconUrl(this.id, this.icon);
  }

  get hasIcon() {
    return !!this.icon || !!this.unicodeEmoji;
  }

  static constructIconUrl(
    roleId: Snowflake,
    hash?: string | null,
    size: Sizes = 64,
    format: ChannelIconFormat = ImageFormat.WebP,
  ) {
    if (!hash) return null;
    return REST.makeCDNUrl(
      CDNRoutes.roleIcon(roleId, hash, format, size, hash.startsWith("a_")),
    );
  }

  get members() {
    return this.space?.members.all.filter((member) =>
      member.roles.has(this.id),
    );
  }

  // Backwards-compat getter for anything still reading .permissions
  get permissions() {
    return this.allow;
  }

  update(data: APIRole) {
    this.id = data.id;
    this.spaceId = data.spaceId;

    if (data.space) this._space = this.app.spaces.add(data.space);

    this.name = data.name;
    this.color = data.color;
    this.icon = data.icon ?? null;
    this.unicodeEmoji = data.unicodeEmoji ?? null;
    this.style = data.style ?? null;
    this.position = data.position;
    this.hoist = data.hoist;
    this.mentionable = data.mentionable;
    this.botUserId = data.botUserId ? String(data.botUserId) : null;

    const allowVal = data.allow ?? 0n;
    this.allow = BitField.fromString(permissionFlags, allowVal.toString());
    this.deny = BitField.fromString(permissionFlags, data.deny.toString());

    this.flags = BitField.fromString(roleFlags, data.flags.toString());

    this.createdAt = new Date(data.createdAt);
    this.updatedAt = new Date(data.updatedAt);

    this.raw = data;
  }

  delete() {
    return this.app.rest.delete(`/spaces/${this.spaceId}/roles/${this.id}`);
  }

  async addMembers(userIds: Snowflake[]) {
    const space = this.space;
    if (!space) throw new Error("Space not found");

    const touched = userIds
      .map((userId) => space.members.get(userId))
      .filter(Boolean);

    const snapshot = touched.map((member) => ({
      member: member!,
      hadRole: member!.roles.has(this.id),
    }));

    for (const { member, hadRole } of snapshot) {
      if (hadRole) continue;
      member.roles.add(this.id);
      member.invalidateChannelPermCache();
    }

    try {
      await this.app.rest.put(
        `/spaces/${this.spaceId}/members/roles/${this.id}`,
        { userIds },
      );
    } catch (error) {
      for (const { member, hadRole } of snapshot) {
        if (hadRole) continue;
        member.roles.delete(this.id);
        member.invalidateChannelPermCache();
      }
      throw error;
    }
  }

  toJSON() {
    return this.raw;
  }
}
