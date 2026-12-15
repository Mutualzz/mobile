import { mergeSpaceProfile } from "@mutualzz/client";
import type {
  APIProfileMusicArtistTracks,
  APIProfileMusicSearchResult,
  APISpaceMember,
  APISpaceMemberProfile,
  APISpaceMemberProfileSaveResult,
  APISpaceMemberProfileVersion,
  APIUserProfile,
  APIUserProfileVersion,
  Snowflake,
} from "@mutualzz/types";
import { HttpStatusCode } from "@mutualzz/types";
import {
  makeAutoObservable,
  observable,
  type ObservableMap,
  type ObservableSet,
} from "mobx";
import type { AppStore } from "./App.store";
import { SpaceMemberProfile } from "./objects/SpaceMemberProfile";
import { UserProfile } from "./objects/UserProfile";

export type SpaceProfileSavePayload = Partial<
  Omit<APISpaceMemberProfile, "spaceId" | "userId" | "updatedAt">
> &
  Partial<
    Pick<APISpaceMember, "nickname" | "avatar" | "banner" | "bio" | "pronouns">
  > & {
    profileMusicUrl?: string | null;
    profileMusicTrackId?: string | null;
    profileMusicTrackSource?: "itunes" | null;
    profileMusicTitle?: string | null;
    profileMusicAuthorName?: string | null;
  };

const spaceProfileKey = (spaceId: Snowflake, userId: Snowflake) =>
  `${spaceId}:${userId}`;

export class ProfileStore {
  readonly profiles: ObservableMap<string, UserProfile>;
  readonly spaceProfiles: ObservableMap<string, SpaceMemberProfile>;
  private readonly restrictedUserIds: ObservableSet<string> = observable.set();
  private readonly pending = new Map<
    string,
    Promise<UserProfile | undefined>
  >();
  private readonly pendingSpaceProfiles = new Map<
    string,
    Promise<SpaceMemberProfile | undefined>
  >();

  constructor(private readonly app: AppStore) {
    this.profiles = observable.map();
    this.spaceProfiles = observable.map();
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get(userId: Snowflake) {
    return this.profiles.get(userId);
  }

  getSpaceProfile(spaceId: Snowflake, userId: Snowflake) {
    return this.spaceProfiles.get(spaceProfileKey(spaceId, userId));
  }

  addSpaceProfile(profile: APISpaceMemberProfile) {
    const key = spaceProfileKey(profile.spaceId, profile.userId);
    const existing = this.spaceProfiles.get(key);
    if (existing) return existing.update(profile);

    const created = new SpaceMemberProfile(profile);
    this.spaceProfiles.set(key, created);
    return created;
  }

  forgetSpaceProfile(spaceId: Snowflake, userId: Snowflake) {
    const key = spaceProfileKey(spaceId, userId);
    this.spaceProfiles.delete(key);
    this.pendingSpaceProfiles.delete(key);
  }

  async resolveSpaceProfile(
    spaceId: Snowflake,
    userId: Snowflake,
    force = false,
  ) {
    const key = spaceProfileKey(spaceId, userId);
    if (this.spaceProfiles.has(key) && !force) {
      return this.spaceProfiles.get(key);
    }

    const inflight = this.pendingSpaceProfiles.get(key);
    if (inflight && !force) return inflight;

    const request = this.app.rest
      .get<APISpaceMemberProfile>(
        `/spaces/${spaceId}/members/${userId}/profile`,
      )
      .then((profile) => (profile ? this.addSpaceProfile(profile) : undefined))
      .catch(() => undefined)
      .finally(() => {
        this.pendingSpaceProfiles.delete(key);
      });

    this.pendingSpaceProfiles.set(key, request);
    return request;
  }

  async fetchOwnSpaceProfile(spaceId: Snowflake) {
    const profile = await this.app.rest.get<APISpaceMemberProfile>(
      `/@me/profile/spaces/${spaceId}`,
    );
    return profile ? this.addSpaceProfile(profile) : undefined;
  }

  getMergedSpaceProfile(spaceId: Snowflake, userId: Snowflake) {
    const mainProfile = this.profiles.get(userId);
    if (!mainProfile) return null;

    const member = this.app.spaces.get(spaceId)?.members.get(userId);
    return mergeSpaceProfile(
      mainProfile,
      this.getSpaceProfile(spaceId, userId),
      member
        ? { banner: member.banner, bio: member.bio, pronouns: member.pronouns }
        : null,
    );
  }

  async onSpaceProfileChanged(spaceId: Snowflake, userId: Snowflake) {
    if (!this.spaceProfiles.has(spaceProfileKey(spaceId, userId))) return;
    await this.resolveSpaceProfile(spaceId, userId, true);
  }

  async saveSpaceProfile(spaceId: Snowflake, payload: SpaceProfileSavePayload) {
    const result = await this.app.rest.put<APISpaceMemberProfileSaveResult>(
      `/@me/profile/spaces/${spaceId}`,
      payload,
    );
    if (!result) return undefined;

    if (result.member) {
      this.app.spaces.get(spaceId)?.members.update(result.member);
    }

    return this.addSpaceProfile(result.profile);
  }

  async getSpaceVersions(spaceId: Snowflake) {
    const versions = await this.app.rest.get<APISpaceMemberProfileVersion[]>(
      `/@me/profile/spaces/${spaceId}/versions`,
    );
    return versions ?? [];
  }

  async deleteSpaceVersion(spaceId: Snowflake, versionId: string) {
    await this.app.rest.delete(
      `/@me/profile/spaces/${spaceId}/versions/${versionId}`,
    );
  }

  async getVersions() {
    const versions = await this.app.rest.get<APIUserProfileVersion[]>(
      "/@me/profile/versions",
    );
    return versions ?? [];
  }

  async deleteVersion(versionId: string) {
    await this.app.rest.delete(`/@me/profile/versions/${versionId}`);
  }

  isProfileRestricted(userId: Snowflake) {
    const me = this.app.account?.id;
    if (!me || userId === me) return false;
    if (this.app.relationships.isBlocked(userId)) return true;
    return this.restrictedUserIds.has(userId);
  }

  add(profile: APIUserProfile) {
    const existing = this.profiles.get(profile.userId);
    if (existing) {
      existing.update(profile);
      return existing;
    }

    this.restrictedUserIds.delete(profile.userId);
    const created = new UserProfile(profile);
    this.profiles.set(profile.userId, created);
    return created;
  }

  update(profile: APIUserProfile) {
    const existing = this.profiles.get(profile.userId);
    if (existing) existing.update(profile);
    else this.add(profile);
  }

  async resolve(userId: Snowflake, force = false) {
    if (this.profiles.has(userId) && !force) {
      return this.profiles.get(userId);
    }

    const inflight = this.pending.get(userId);
    if (inflight && !force) return inflight;

    const request = this.app.rest
      .get<APIUserProfile>(`/users/${userId}/profile`)
      .then((profile) => {
        if (!profile) return undefined;
        return this.add(profile);
      })
      .catch((err: unknown) => {
        const info =
          err && typeof err === "object"
            ? (err as { status?: number; message?: string })
            : {};
        const isNotFound =
          info.status === HttpStatusCode.NotFound ||
          info.message === "User not found";

        if (isNotFound) {
          this.profiles.delete(userId);
          this.restrictedUserIds.add(userId);
        }

        return undefined;
      })
      .finally(() => {
        this.pending.delete(userId);
      });

    this.pending.set(userId, request);
    return request;
  }

  async save(
    payload: Omit<APIUserProfile, "userId" | "configured" | "updatedAt"> & {
      profileMusicUrl?: string | null;
      profileMusicTrackId?: string | null;
      profileMusicTrackSource?: "itunes" | null;
      profileMusicTitle?: string | null;
      profileMusicAuthorName?: string | null;
    },
  ) {
    const result = await this.app.rest.put<APIUserProfile>(
      "@me/profile",
      payload,
    );
    if (!result) return undefined;
    return this.add(result);
  }

  searchMusic(query: string, opts: { limit?: number } = {}) {
    return this.app.rest.get<APIProfileMusicSearchResult>(
      "@me/profile/music/search",
      { q: query, limit: opts.limit ?? 20 },
    );
  }

  getMusicArtistTracks(artistId: string) {
    return this.app.rest.get<APIProfileMusicArtistTracks>(
      `@me/profile/music/artists/${encodeURIComponent(artistId)}/tracks`,
    );
  }

  uploadAsset(
    type: "banner" | "background" | "image" | "music" | "font",
    file: {
      uri: string;
      type: string;
      name: string;
    },
  ) {
    const formData = new FormData();
    formData.append("file", file as unknown as Blob);

    return this.app.rest.postFormData<{ hash: string }>(
      `@me/profile/assets?type=${type}`,
      formData,
    );
  }

  clear() {
    this.profiles.clear();
    this.pending.clear();
    this.restrictedUserIds.clear();
    this.spaceProfiles.clear();
    this.pendingSpaceProfiles.clear();
  }
}
