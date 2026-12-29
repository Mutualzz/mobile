import { commandMentionRegex } from "@mutualzz/client";
import { maskMarkdownEscapes } from "@mutualzz/validators";
import { APP_URL_IN_TEXT_SOURCE } from "@utils/appUrl";

export interface MentionEntity {
  start: number;
  end: number;
  type: "user" | "role" | "channel" | "timestamp" | "appLink" | "command";
  id: string;
}

interface EditRange {
  start: number;
  oldEnd: number;
  newEnd: number;
}

function computeEditRange(prev: string, next: string): EditRange | null {
  if (prev === next) return null;

  const maxLen = Math.min(prev.length, next.length);
  let prefix = 0;
  while (prefix < maxLen && prev[prefix] === next[prefix]) prefix++;

  const maxSuffix = maxLen - prefix;
  let suffix = 0;
  while (
    suffix < maxSuffix &&
    prev[prev.length - 1 - suffix] === next[next.length - 1 - suffix]
  )
    suffix++;

  return {
    start: prefix,
    oldEnd: prev.length - suffix,
    newEnd: next.length - suffix,
  };
}

export function shiftEntitiesForEdit(
  entities: MentionEntity[],
  prev: string,
  next: string,
): MentionEntity[] {
  if (entities.length === 0) return entities;

  const edit = computeEditRange(prev, next);
  if (!edit) return entities;

  const delta = edit.newEnd - edit.oldEnd;
  const result: MentionEntity[] = [];

  for (const entity of entities) {
    if (entity.end <= edit.start) {
      result.push(entity);
    } else if (entity.start >= edit.oldEnd) {
      result.push({
        ...entity,
        start: entity.start + delta,
        end: entity.end + delta,
      });
    }
  }

  return result;
}

export const entityToRawMarkdown = (entity: MentionEntity) =>
  entity.type === "role"
    ? `<@&${entity.id}>`
    : entity.type === "channel"
      ? `<#${entity.id}>`
      : entity.type === "timestamp" ||
          entity.type === "appLink" ||
          entity.type === "command"
        ? entity.id
        : `<@${entity.id}>`;

export function escapeEntityAtCaret(
  text: string,
  entities: MentionEntity[],
  caret: number,
): { text: string; entities: MentionEntity[] } | null {
  if (text[caret - 1] !== "\\") return null;

  const entity = entities.find((candidate) => candidate.start === caret);
  if (!entity) return null;

  const nextText =
    text.slice(0, entity.start) +
    entityToRawMarkdown(entity) +
    text.slice(entity.end);
  const remaining = entities.filter((candidate) => candidate !== entity);

  return {
    text: nextText,
    entities: shiftEntitiesForEdit(remaining, text, nextText),
  };
}

export function entitiesToRawMarkdown(
  text: string,
  entities: MentionEntity[],
): string {
  if (entities.length === 0) return text;

  const sorted = [...entities].sort((a, b) => a.start - b.start);
  let result = "";
  let cursor = 0;

  for (const entity of sorted) {
    if (entity.start < cursor || entity.end > text.length) continue;
    result += text.slice(cursor, entity.start);
    result += entityToRawMarkdown(entity);
    cursor = entity.end;
  }

  result += text.slice(cursor);
  return result;
}

const RAW_MENTION_REGEX = new RegExp(
  `<@!?(\\d+)>|<@&(\\d+)>|<#(\\d+)>|(<t:-?\\d{1,13}(?::[tTdDfFR])?>)|${commandMentionRegex.source}|(${APP_URL_IN_TEXT_SOURCE})`,
  "g",
);

export function rawMarkdownToFriendly(
  raw: string,
  resolveUserLabel: (id: string) => string | undefined,
  resolveRoleLabel: (id: string) => string | undefined,
  resolveChannelLabel?: (id: string) => string | undefined,
  resolveTimestampLabel?: (raw: string) => string | null,
  resolveAppLinkLabel?: (url: string) => string | null,
): { text: string; entities: MentionEntity[] } {
  const entities: MentionEntity[] = [];
  const maskedRaw = maskMarkdownEscapes(raw);
  let result = "";
  let cursor = 0;

  RAW_MENTION_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = RAW_MENTION_REGEX.exec(maskedRaw))) {
    const [
      maskedFull,
      userId,
      roleId,
      channelId,
      timestampRaw,
      commandName,
      ,
      maskedAppUrl,
    ] = match;
    const full = raw.slice(match.index, match.index + maskedFull.length);
    const appUrl = maskedAppUrl ? full : undefined;
    result += raw.slice(cursor, match.index);

    if (userId) {
      const label = `@${resolveUserLabel(userId) ?? userId}`;
      entities.push({
        start: result.length,
        end: result.length + label.length,
        type: "user",
        id: userId,
      });
      result += label;
    } else if (roleId) {
      const label = `@${resolveRoleLabel(roleId) ?? roleId}`;
      entities.push({
        start: result.length,
        end: result.length + label.length,
        type: "role",
        id: roleId,
      });
      result += label;
    } else if (channelId) {
      const channelLabel = resolveChannelLabel?.(channelId);
      if (!channelLabel) {
        result += full;
      } else {
        const label = `#${channelLabel}`;
        entities.push({
          start: result.length,
          end: result.length + label.length,
          type: "channel",
          id: channelId,
        });
        result += label;
      }
    } else if (timestampRaw) {
      const label = resolveTimestampLabel?.(timestampRaw);
      if (!label) {
        result += full;
      } else {
        entities.push({
          start: result.length,
          end: result.length + label.length,
          type: "timestamp",
          id: timestampRaw,
        });
        result += label;
      }
    } else if (commandName) {
      const label = `/${commandName}`;
      entities.push({
        start: result.length,
        end: result.length + label.length,
        type: "command",
        id: full,
      });
      result += label;
    } else if (appUrl) {
      const label = resolveAppLinkLabel?.(appUrl);
      if (!label) {
        result += full;
      } else {
        entities.push({
          start: result.length,
          end: result.length + label.length,
          type: "appLink",
          id: appUrl,
        });
        result += label;
      }
    }

    cursor = match.index + full.length;
  }

  result += raw.slice(cursor);
  return { text: result, entities };
}

const TYPED_PILL_REGEX = new RegExp(
  `(<t:-?\\d{1,13}(?::[tTdDfFR])?>)|<#(\\d+)>|${commandMentionRegex.source}|(${APP_URL_IN_TEXT_SOURCE})`,
  "g",
);

const isInsideCode = (textBefore: string) =>
  (textBefore.split("```").length - 1) % 2 === 1 ||
  (textBefore.replace(/```/g, "").split("`").length - 1) % 2 === 1;

interface PillLabelResolvers {
  timestamp: (raw: string) => string | null;
  channel: (channelId: string) => string | null;
  appLink: (url: string) => string | null;
}

export function convertTypedPills(
  text: string,
  entities: MentionEntity[],
  caret: number,
  isTyping: boolean,
  resolvers: PillLabelResolvers,
): { text: string; entities: MentionEntity[]; caret: number } | null {
  const matches = [
    ...maskMarkdownEscapes(text).matchAll(TYPED_PILL_REGEX),
  ].filter((match) => {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (match[5] && isTyping && end === caret) return false;
    if (isInsideCode(text.slice(0, start))) return false;
    return !entities.some((entity) => entity.start < end && entity.end > start);
  });
  if (matches.length === 0) return null;

  let nextText = text;
  let nextEntities = entities;
  let nextCaret = caret;

  for (const match of matches.reverse()) {
    const [maskedRaw, timestampRaw, channelId, commandName, , maskedAppUrl] =
      match;
    const raw = text.slice(
      match.index ?? 0,
      (match.index ?? 0) + maskedRaw.length,
    );
    const appUrl = maskedAppUrl ? raw : undefined;
    const entity: Pick<MentionEntity, "type" | "id"> | null = timestampRaw
      ? { type: "timestamp", id: timestampRaw }
      : channelId
        ? { type: "channel", id: channelId }
        : commandName
          ? { type: "command", id: raw }
          : appUrl
            ? { type: "appLink", id: appUrl }
            : null;
    if (!entity) continue;

    const label =
      entity.type === "timestamp"
        ? resolvers.timestamp(entity.id)
        : entity.type === "channel"
          ? resolvers.channel(entity.id)
          : entity.type === "command"
            ? `/${commandName}`
            : resolvers.appLink(entity.id);
    if (!label) continue;

    const start = match.index ?? 0;
    const end = start + raw.length;
    const replaced = nextText.slice(0, start) + label + nextText.slice(end);
    nextEntities = [
      ...shiftEntitiesForEdit(nextEntities, nextText, replaced),
      { start, end: start + label.length, ...entity },
    ];
    if (nextCaret >= end) nextCaret += label.length - raw.length;
    nextText = replaced;
  }

  return nextText === text
    ? null
    : { text: nextText, entities: nextEntities, caret: nextCaret };
}
