import type { AppStore } from "@stores/App.store";
import type {
  APIExpression,
  APIForumTag,
  APIMessageReactionEmoji,
  Snowflake,
} from "@mutualzz/types";

export const forumQueryKey = (channelId: Snowflake) =>
  ["forum", channelId] as const;

export const forumEmojiToReaction = (
  app: AppStore,
  emojiId: Snowflake | null | undefined,
  emojiName: string | null | undefined,
): APIMessageReactionEmoji | null => {
  if (emojiId) {
    const expression = app.expressions.get(emojiId);
    return {
      type: "expression",
      expression: expression
        ? expression.toJSON()
        : ({ id: emojiId } as APIExpression),
    };
  }
  if (emojiName) return { type: "unicode", value: emojiName };
  return null;
};

export const sortedForumTags = (tags: APIForumTag[] | undefined) =>
  [...(tags ?? [])].sort((first, second) => first.position - second.position);
