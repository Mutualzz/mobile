import { useAppStore } from "@hooks/useStores";
import { ChannelType, type PresenceStatus } from "@mutualzz/types";
import type { AccountStore } from "@stores/Account.store";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { useTranslation } from "react-i18next";

export type PreviewPersonKey = "alice" | "bob" | "charlie" | "dana";

const MOCK_PEOPLE: Record<
  PreviewPersonKey,
  { avatarType: number; status: PresenceStatus }
> = {
  alice: { avatarType: 0, status: "online" },
  bob: { avatarType: 1, status: "idle" },
  charlie: { avatarType: 2, status: "dnd" },
  dana: { avatarType: 3, status: "offline" },
};

const MAX_CHANNEL_ROWS = 10;
const OTHER_PERSON_KEYS = ["bob", "charlie", "dana"] as const;

export interface PreviewPerson {
  key: PreviewPersonKey;
  name: string;
  status: PresenceStatus;
  user: AccountStore | User | null;
  member?: SpaceMember;
  roleColor?: string | null;
  accentColor?: string | null;
  mockAvatarType: number;
  isOwner: boolean;
}

export interface PreviewVoiceMember {
  person: PreviewPerson;
  speaking: boolean;
}

export interface PreviewChannelRow {
  id: string;
  name: string;
  type: ChannelType;
  category: boolean;
  nested: boolean;
  active: boolean;
  unread: boolean;
  mentionCount: number;
  voiceMembers: PreviewVoiceMember[];
}

export type PreviewPeople = Record<PreviewPersonKey, PreviewPerson>;

export interface PreviewData {
  railSpaces: Space[];
  spaceName: string;
  channelName: string;
  topic: string;
  channelRows: PreviewChannelRow[];
  people: PreviewPeople;
}

const createChannelRow = (
  row: Pick<PreviewChannelRow, "id" | "name" | "type" | "category"> &
    Partial<PreviewChannelRow>,
): PreviewChannelRow => ({
  nested: false,
  active: false,
  unread: false,
  mentionCount: 0,
  voiceMembers: [],
  ...row,
});

const buildSpaceChannelRows = (
  spaceChannels: Channel[],
  voiceMembers: PreviewVoiceMember[],
) => {
  const rows: PreviewChannelRow[] = [];
  let textChannelIndex = 0;
  let voiceMembersPlaced = false;

  for (const channel of spaceChannels) {
    if (rows.length >= MAX_CHANNEL_ROWS) break;
    if (
      !channel.isCategory &&
      !channel.isTextChannel &&
      !channel.isVoiceChannel
    )
      continue;

    const isText = channel.isTextChannel;
    const placeVoiceMembers = channel.isVoiceChannel && !voiceMembersPlaced;
    if (placeVoiceMembers) voiceMembersPlaced = true;

    rows.push(
      createChannelRow({
        id: channel.id,
        name: channel.name ?? "",
        type: channel.type,
        category: channel.isCategory,
        nested: channel.hasParent,
        active: isText && textChannelIndex === 0,
        unread: isText && (textChannelIndex === 1 || textChannelIndex === 2),
        mentionCount: isText && textChannelIndex === 2 ? 3 : 0,
        voiceMembers: placeVoiceMembers ? voiceMembers : [],
      }),
    );

    if (isText) textChannelIndex++;
  }

  return rows;
};

export const usePreviewData = (): PreviewData => {
  const app = useAppStore();
  const { t } = useTranslation("settings");
  const account = app.account;
  const creatorSpaceId = app.themeCreator.spaceId;

  const space =
    (creatorSpaceId ? app.spaces.get(creatorSpaceId) : undefined) ??
    app.spaces.active ??
    app.spaces.positioned[0] ??
    null;

  const railSpaces = space
    ? [
        space,
        ...app.spaces.positioned.filter(
          (otherSpace) => otherSpace.id !== space.id,
        ),
      ].slice(0, 4)
    : [];

  const mockPerson = (key: PreviewPersonKey): PreviewPerson => ({
    key,
    name: t(`themeCreator.mock.names.${key}`),
    status: MOCK_PEOPLE[key].status,
    user: null,
    mockAvatarType: MOCK_PEOPLE[key].avatarType,
    isOwner: false,
  });

  const accountMember = account ? space?.members.get(account.id) : undefined;
  const you: PreviewPerson = account
    ? {
        key: "alice",
        name: accountMember?.displayName ?? account.displayName,
        status: app.presence.get(account.id)?.status ?? "online",
        user: account,
        member: accountMember,
        roleColor: accountMember?.highestRole?.color ?? null,
        accentColor: account.accentColor,
        mockAvatarType: MOCK_PEOPLE.alice.avatarType,
        isOwner: space?.ownerId === account.id,
      }
    : mockPerson("alice");

  const otherMembers = (space?.members.all ?? []).filter(
    (member) => member.userId !== account?.id && !!member.user,
  );

  const others = OTHER_PERSON_KEYS.map((key, index): PreviewPerson => {
    const member = otherMembers[index];
    const user = member?.user;
    if (!member || !user) return mockPerson(key);

    return {
      key,
      name: member.displayName,
      status: app.presence.get(member.userId)?.status ?? "offline",
      user,
      member,
      roleColor: member.highestRole?.color ?? null,
      accentColor: user.accentColor,
      mockAvatarType: MOCK_PEOPLE[key].avatarType,
      isOwner: space?.ownerId === member.userId,
    };
  });

  const people: PreviewPeople = {
    alice: you,
    bob: others[0],
    charlie: others[1],
    dana: others[2],
  };

  const voiceMembers: PreviewVoiceMember[] = [
    { person: people.bob, speaking: true },
    { person: people.charlie, speaking: false },
  ];

  const spaceChannelRows = space
    ? buildSpaceChannelRows(space.channels, voiceMembers)
    : [];
  const hasTextChannel = spaceChannelRows.some(
    (row) => row.type === ChannelType.Text,
  );

  const channelRows = hasTextChannel
    ? spaceChannelRows
    : [
        createChannelRow({
          id: "mock-text-category",
          name: t("themeCreator.mock.categories.text"),
          type: ChannelType.Category,
          category: true,
        }),
        createChannelRow({
          id: "mock-general",
          name: t("themeCreator.mock.channels.general"),
          type: ChannelType.Text,
          category: false,
          nested: true,
          active: true,
        }),
        createChannelRow({
          id: "mock-announcements",
          name: t("themeCreator.mock.channels.announcements"),
          type: ChannelType.Text,
          category: false,
          nested: true,
          unread: true,
        }),
        createChannelRow({
          id: "mock-memes",
          name: t("themeCreator.mock.channels.memes"),
          type: ChannelType.Text,
          category: false,
          nested: true,
          unread: true,
          mentionCount: 3,
        }),
        createChannelRow({
          id: "mock-music",
          name: t("themeCreator.mock.channels.music"),
          type: ChannelType.Text,
          category: false,
          nested: true,
        }),
        createChannelRow({
          id: "mock-voice-category",
          name: t("themeCreator.mock.categories.voice"),
          type: ChannelType.Category,
          category: true,
        }),
        createChannelRow({
          id: "mock-lounge",
          name: t("themeCreator.mock.channels.lounge"),
          type: ChannelType.Voice,
          category: false,
          nested: true,
          voiceMembers,
        }),
      ];

  const activeRow = channelRows.find((row) => row.active);
  const activeChannel = activeRow
    ? space?.channels.find((channel) => channel.id === activeRow.id)
    : undefined;

  return {
    railSpaces,
    spaceName: space?.name ?? t("themeCreator.mock.spaceName"),
    channelName: activeRow?.name ?? t("themeCreator.mock.channels.general"),
    topic: activeChannel?.topic || t("themeCreator.mock.topic"),
    channelRows,
    people,
  };
};
