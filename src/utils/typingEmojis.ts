import {
  ExpressionType,
  type APITypingEmoji,
  type APITypingEmojis,
  type TypingEmojiAnimation,
} from "@mutualzz/types";
import { Expression } from "@stores/objects/Expression";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { action, observable } from "mobx";

const failedExpressionIds = observable.set<string>();

export const markTypingEmojiFailed = action((expressionId: string) => {
  failedExpressionIds.add(expressionId);
});

const isTrioLoadable = (trio: APITypingEmojis) =>
  trio.every(
    (slot) => slot.type !== "expression" || !failedExpressionIds.has(slot.id),
  );

const isSpaceTrioUsable = (trio: APITypingEmojis, member: SpaceMember) =>
  trio.every(
    (slot) =>
      slot.type !== "expression" ||
      !slot.spaceId ||
      slot.spaceId === member.spaceId ||
      member.hasPermission("UseExternalEmojis"),
  );

export interface ResolvedTypingEmojis {
  emojis: APITypingEmojis;
  animation: TypingEmojiAnimation;
}

interface TypingEmojiSource {
  typingEmojis?: APITypingEmojis | null;
  typingEmojiAnimation?: TypingEmojiAnimation | null;
}

export function resolveTypingEmojis(
  user: TypingEmojiSource | null | undefined,
  member: SpaceMember | null | undefined,
  showCustomTypingEmojis: boolean,
): ResolvedTypingEmojis | null {
  if (!showCustomTypingEmojis) return null;

  const spaceTrio = member?.typingEmojis;
  if (
    member &&
    spaceTrio &&
    isTrioLoadable(spaceTrio) &&
    isSpaceTrioUsable(spaceTrio, member)
  )
    return {
      emojis: spaceTrio,
      animation: member.typingEmojiAnimation ?? "bounce",
    };

  const mainTrio = user?.typingEmojis;
  if (mainTrio && isTrioLoadable(mainTrio))
    return {
      emojis: mainTrio,
      animation: user?.typingEmojiAnimation ?? "bounce",
    };

  return null;
}

interface TypingTextSource {
  typingText?: string | null;
}

export function resolveTypingText(
  user: TypingTextSource | null | undefined,
  member: TypingTextSource | null | undefined,
  showCustomTypingIndicators: boolean,
) {
  if (!showCustomTypingIndicators) return null;
  return member?.typingText || user?.typingText || null;
}

export function typingExpressionUrl(slot: APITypingEmoji) {
  if (slot.type !== "expression") return null;
  return Expression.constructUrl(slot.id, slot.animated, slot.assetHash, 64);
}

export function canPickTypingEmoji(
  meId: string,
  emoji: Expression,
  contextSpaceId: string | null,
  contextMember: SpaceMember | null | undefined,
  joinedSpaceIds: readonly string[],
) {
  if (emoji.type !== ExpressionType.Emoji) return false;
  if (!emoji.spaceId) return emoji.authorId === meId;
  if (!joinedSpaceIds.includes(emoji.spaceId)) return false;
  if (!contextSpaceId || emoji.spaceId === contextSpaceId) return true;
  return !!contextMember?.hasPermission("UseExternalEmojis");
}
