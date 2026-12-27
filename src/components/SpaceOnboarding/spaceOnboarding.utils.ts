import {
  permissionFlags,
  resolveBaseBits,
  resolveEffectiveChannelBits,
} from "@mutualzz/bitfield";
import {
  ChannelType,
  ONBOARDING_FORBIDDEN_PERMISSIONS,
  onboardingChannelIds,
  type APIOnboardingOption,
  type APISpaceOnboarding,
} from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";

export const onboardingQueryKey = (spaceId: string) =>
  ["space", spaceId, "onboarding"] as const;

const FORBIDDEN_ROLE_BITS = ONBOARDING_FORBIDDEN_PERMISSIONS.reduce<bigint>(
  (bits, flag) => bits | permissionFlags[flag],
  0n,
);

export const isRoleSafeForOnboarding = (role: Role) =>
  (role.allow.bits & FORBIDDEN_ROLE_BITS) === 0n;

export const needsOnboarding = (member: SpaceMember | null | undefined) =>
  !!member &&
  member.flags.has("OnboardingStarted") &&
  !member.flags.has("OnboardingCompleted");

export const isOnboardingChannel = (channel: Channel) =>
  channel.type !== ChannelType.Category && !channel.isThread;

const toOverwrites = (channel: Channel | null | undefined) =>
  channel
    ? channel.overwrites.map((overwrite) => ({
        roleId: overwrite.roleId ?? null,
        userId: overwrite.userId ?? null,
        allow: overwrite.allow.bits,
        deny: overwrite.deny.bits,
      }))
    : null;

export const everyoneChannelBits = (space: Space, channel: Channel) => {
  const roles = space.roles.all.map((role) => ({
    id: role.id,
    allow: role.allow.bits,
    deny: role.deny.bits,
    permissions: role.allow.bits,
  }));
  const baseBits = resolveBaseBits(space.id, roles, [space.id]);
  return resolveEffectiveChannelBits({
    baseBits,
    userId: "0",
    everyoneRoleId: space.id,
    memberRoleIds: [space.id],
    parentOverwrites: toOverwrites(channel.parent),
    channelOverwrites: toOverwrites(channel),
  });
};

const hasBits = (bits: bigint, needed: bigint) => (bits & needed) === needed;

export const everyoneCanView = (space: Space, channel: Channel) =>
  hasBits(everyoneChannelBits(space, channel), permissionFlags.ViewChannel);

export const everyoneCanSend = (space: Space, channel: Channel) =>
  hasBits(
    everyoneChannelBits(space, channel),
    permissionFlags.ViewChannel | permissionFlags.SendMessages,
  );

export const onboardingCategoryChildren =
  (space: Space) => (channelId: string) => {
    const category = space.channels.find(
      (channel) =>
        channel.id === channelId && channel.type === ChannelType.Category,
    );
    if (!category) return null;
    return space.channels
      .filter(
        (channel) =>
          channel.parentId === category.id && isOnboardingChannel(channel),
      )
      .map((channel) => channel.id);
  };

export const onboardingRequirementCounts = (
  space: Space,
  onboarding: Pick<APISpaceOnboarding, "mode" | "defaultChannelIds"> & {
    prompts: { options: Pick<APIOnboardingOption, "channelIds">[] }[];
  },
) => {
  const channels = onboardingChannelIds(
    {
      mode: onboarding.mode,
      defaultChannelIds: onboarding.defaultChannelIds,
      prompts: onboarding.prompts as APISpaceOnboarding["prompts"],
    },
    onboardingCategoryChildren(space),
  )
    .map((channelId) =>
      space.channels.find((channel) => channel.id === channelId),
    )
    .filter((channel): channel is Channel => !!channel);
  return {
    visible: channels.filter((channel) => everyoneCanView(space, channel))
      .length,
    sendable: channels.filter((channel) => everyoneCanSend(space, channel))
      .length,
  };
};

export const firstOnboardingChannel = (
  space: Space,
  onboarding: APISpaceOnboarding,
) =>
  onboarding.defaultChannelIds
    .map((channelId) =>
      space.channels.find((channel) => channel.id === channelId),
    )
    .find(
      (channel): channel is Channel =>
        !!channel &&
        channel.canRedirect &&
        !!space.members.me?.canViewChannel(channel),
    ) ?? null;

const byPosition = (first: Channel, second: Channel) =>
  (first.position ?? 0) - (second.position ?? 0);

export interface OnboardingChannelGroup {
  category: Channel | null;
  channels: Channel[];
}

export const groupOnboardingChannels = (
  space: Space,
): OnboardingChannelGroup[] => {
  const listed = space.channels.filter(isOnboardingChannel);
  const groups: OnboardingChannelGroup[] = [];
  const uncategorized = listed
    .filter((channel) => !channel.parentId)
    .sort(byPosition);
  if (uncategorized.length > 0)
    groups.push({ category: null, channels: uncategorized });
  for (const category of space.channels
    .filter((channel) => channel.type === ChannelType.Category)
    .sort(byPosition)) {
    const channels = listed
      .filter((channel) => channel.parentId === category.id)
      .sort(byPosition);
    if (channels.length > 0) groups.push({ category, channels });
  }
  return groups;
};
