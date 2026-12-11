import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelType, type Snowflake } from "@mutualzz/types";
import type { AppStore } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";
import type { User } from "@stores/objects/User";

const RESULT_LIMIT = 25;
const RECENT_LIMIT = 8;
const FRIEND_LIMIT = 5;
const UNREAD_LIMIT = 5;

export type UserRelation = "friend" | "pending" | "mutual" | "none";

export interface UserResult {
  kind: "user";
  id: Snowflake;
  user: User;
  channel: Channel | null;
  relation: UserRelation;
  nickname: string | null;
  mutualSpaces: number;
}

export interface ChannelResult {
  kind: "channel";
  id: Snowflake;
  channel: Channel;
}

export type QuickSwitcherResult = UserResult | ChannelResult;

export interface QuickSwitcherSection {
  id: "recent" | "friends" | "unread" | "results";
  results: QuickSwitcherResult[];
}

interface UserCandidate {
  user: User;
  channel: Channel | null;
  recency: number;
  nicknames: Set<string>;
  mutualSpaces: number;
}

const normalizeName = (name: string) =>
  name.normalize("NFKD").replace(/\p{M}/gu, "").trim().toLowerCase();

function scoreName(name: string | null | undefined, query: string) {
  if (!name) return 0;
  const normalized = normalizeName(name);

  if (normalized === query) return 200;
  if (normalized.startsWith(query)) return 120;
  if (normalized.split(/[\s._-]+/).some((word) => word.startsWith(query)))
    return 80;
  if (normalized.includes(query)) return 40;
  return 0;
}

const recencyBonus = (index: number) => Math.max(0, 15 - index);

function isUnread(app: AppStore, channel: Channel) {
  const readState = app.readStates.get(channel.id);
  return !!readState?.isUnread && !readState.isMuted;
}

function collectUsers(app: AppStore, includeMembers: boolean) {
  const candidates = new Map<Snowflake, UserCandidate>();

  const ensure = (user: User) => {
    let candidate = candidates.get(user.id);
    if (!candidate) {
      candidate = {
        user,
        channel: null,
        recency: 0,
        nicknames: new Set(),
        mutualSpaces: 0,
      };
      candidates.set(user.id, candidate);
    }
    return candidate;
  };

  app.channels.dms.forEach((channel, index) => {
    const recipient = channel.dmRecipient;
    if (!recipient) return;
    const candidate = ensure(recipient);
    candidate.channel = channel;
    candidate.recency = recencyBonus(index);
  });

  for (const relationship of app.relationships.allNonBlocked)
    if (relationship.otherUser) ensure(relationship.otherUser);

  if (!includeMembers) return candidates;

  for (const space of app.spaces.all) {
    for (const member of space.members.all) {
      const user = member.user;
      if (!user || user.id === app.account?.id) continue;
      if (!candidates.has(user.id) && app.relationships.isBlocked(user.id))
        continue;

      const candidate = ensure(user);
      candidate.mutualSpaces++;
      if (member.nickname) candidate.nicknames.add(member.nickname);
    }
  }

  return candidates;
}

function getRelation(app: AppStore, candidate: UserCandidate): UserRelation {
  const relationship = app.relationships.getForMe(candidate.user.id);
  if (relationship?.isFriend) return "friend";
  if (relationship?.isIncomingRequest || relationship?.isOutgoingRequest)
    return "pending";
  return candidate.mutualSpaces > 0 ? "mutual" : "none";
}

function scoreAffinity(
  app: AppStore,
  candidate: UserCandidate,
  relation: UserRelation,
) {
  let score = Math.min(candidate.mutualSpaces, 5) * 2;
  if (candidate.channel) {
    score += 25 + candidate.recency;
    if (isUnread(app, candidate.channel)) score += 10;
  }
  if (relation === "friend") score += 20;
  if (relation === "pending") score += 5;
  if (app.relationships.isBlocked(candidate.user.id)) score -= 60;
  return score;
}

function toUserResult(
  app: AppStore,
  candidate: UserCandidate,
  nickname: string | null = null,
): UserResult {
  return {
    kind: "user",
    id: candidate.user.id,
    user: candidate.user,
    channel: candidate.channel,
    relation: getRelation(app, candidate),
    nickname,
    mutualSpaces: candidate.mutualSpaces,
  };
}

const toChannelResult = (channel: Channel): ChannelResult => ({
  kind: "channel",
  id: channel.id,
  channel,
});

const getSpaceChannels = (app: AppStore) =>
  app.spaces.all.flatMap((space) =>
    app.channels.getNavigableSpaceChannels(space.id),
  );

function getSuggestions(
  app: AppStore,
  showPeople: boolean,
  showChannels: boolean,
): QuickSwitcherSection[] {
  const sections: QuickSwitcherSection[] = [];

  if (showPeople) {
    const users = collectUsers(app, false);
    const recent = app.channels.dms
      .filter((channel) => channel.id !== app.channels.activeId)
      .flatMap((channel): QuickSwitcherResult[] => {
        if (channel.type === ChannelType.GroupDM)
          return [toChannelResult(channel)];
        const candidate =
          channel.dmRecipient && users.get(channel.dmRecipient.id);
        return candidate ? [toUserResult(app, candidate)] : [];
      })
      .slice(0, RECENT_LIMIT);
    sections.push({ id: "recent", results: recent });

    const shownIds = new Set(recent.map((result) => result.id));
    const friends = [...app.relationships.online, ...app.relationships.friends]
      .flatMap((relationship) => {
        const userId = relationship.otherUserIdForMe;
        const candidate = userId ? users.get(userId) : undefined;
        if (!candidate || shownIds.has(candidate.user.id)) return [];
        const channel = candidate.channel;
        if (channel && channel.id === app.channels.activeId) return [];
        shownIds.add(candidate.user.id);
        return [toUserResult(app, candidate)];
      })
      .slice(0, FRIEND_LIMIT);
    sections.push({ id: "friends", results: friends });
  }

  if (showChannels) {
    const channels = getSpaceChannels(app);
    const unread = channels.filter((channel) => isUnread(app, channel));
    const results = showPeople
      ? unread.slice(0, UNREAD_LIMIT)
      : [...new Set([...unread, ...channels])].slice(0, RESULT_LIMIT);
    sections.push({
      id: showPeople ? "unread" : "results",
      results: results.map(toChannelResult),
    });
  }

  return sections.filter((section) => section.results.length > 0);
}

export function parseQuickSwitcherQuery(rawQuery: string) {
  const trimmed = rawQuery.trim();
  const prefix = trimmed[0];
  const hasPrefix = prefix === "@" || prefix === "#";

  return {
    text: hasPrefix ? trimmed.slice(1).trim() : trimmed,
    showPeople: prefix !== "#",
    showChannels: prefix !== "@",
  };
}

export function getQuickSwitcherSections(
  app: AppStore,
  rawQuery: string,
): QuickSwitcherSection[] {
  const { text, showPeople, showChannels } = parseQuickSwitcherQuery(rawQuery);
  const query = normalizeName(text);
  if (!query) return getSuggestions(app, showPeople, showChannels);

  const matches: { result: QuickSwitcherResult; score: number }[] = [];

  if (showPeople) {
    for (const candidate of collectUsers(app, true).values()) {
      let best = Math.max(
        scoreName(candidate.user.displayName, query),
        scoreName(candidate.user.username, query),
      );
      let matchedNickname: string | null = null;
      for (const nickname of candidate.nicknames) {
        const score = scoreName(nickname, query);
        if (score <= best) continue;
        best = score;
        matchedNickname = nickname;
      }
      if (best === 0) continue;

      const result = toUserResult(app, candidate, matchedNickname);
      matches.push({
        result,
        score: best + scoreAffinity(app, candidate, result.relation),
      });
    }

    app.channels.dms.forEach((channel, index) => {
      if (channel.type !== ChannelType.GroupDM) return;
      const memberScores = channel.dmRecipientsList
        .filter((user) => user.id !== app.account?.id)
        .flatMap((user) => [
          scoreName(user.displayName, query),
          scoreName(user.username, query),
        ]);
      const best = Math.max(
        scoreName(channel.name, query),
        Math.max(0, ...memberScores) / 2,
      );
      if (best === 0) return;

      matches.push({
        result: toChannelResult(channel),
        score:
          best + 20 + recencyBonus(index) + (isUnread(app, channel) ? 10 : 0),
      });
    });
  }

  if (showChannels) {
    for (const channel of getSpaceChannels(app)) {
      const best = scoreName(markdownToPlainText(channel.name), query);
      if (best === 0) continue;

      matches.push({
        result: toChannelResult(channel),
        score:
          best +
          (isUnread(app, channel) ? 10 : 0) +
          (channel.spaceId === app.spaces.activeId ? 10 : 0),
      });
    }
  }

  const results = matches
    .sort((first, second) => second.score - first.score)
    .slice(0, RESULT_LIMIT)
    .map((match) => match.result);

  return results.length > 0 ? [{ id: "results", results }] : [];
}
