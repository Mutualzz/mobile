import {
  type APISpaceGuide,
  type APISpaceOnboarding,
  SpaceGuideTodoAction,
} from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import type { QueryClient } from "@tanstack/react-query";

export const spaceGuideQueryKey = (spaceId: string) =>
  ["space", spaceId, "guide"] as const;

export const isSpaceGuideActive = (
  onboarding: APISpaceOnboarding | null | undefined,
  guide: APISpaceGuide | null | undefined,
) => !!onboarding?.enabled && !!guide?.enabled;

export interface GuideRulesTodo {
  done: boolean;
}

export const guideRulesTodo = (space: Space): GuideRulesTodo | null =>
  space.rulesScreeningEnabled
    ? { done: !space.members.me?.flags.has("PendingRules") }
    : null;

export const spaceGuideProgress = (
  guide: APISpaceGuide,
  rulesTodo: GuideRulesTodo | null = null,
) => {
  const completed = new Set(guide.completedTodoIds);
  const rulesDone = rulesTodo?.done ? 1 : 0;
  return {
    done:
      guide.todos.filter((todo) => completed.has(todo.id)).length + rulesDone,
    total: guide.todos.length + (rulesTodo ? 1 : 0),
  };
};

export const markSpaceGuideTodosDone = (
  queryClient: QueryClient,
  spaceId: string,
  todoIds: string[],
) => {
  if (todoIds.length === 0) return;
  queryClient.setQueryData<APISpaceGuide>(
    spaceGuideQueryKey(spaceId),
    (guide) =>
      guide && {
        ...guide,
        completedTodoIds: [...new Set([...guide.completedTodoIds, ...todoIds])],
      },
  );
};

export const pendingGuideTodos = (
  guide: APISpaceGuide | undefined,
  channelId: string,
  action: SpaceGuideTodoAction,
) => {
  if (!guide?.enabled) return [];
  const completed = new Set(guide.completedTodoIds);
  return guide.todos.filter(
    (todo) =>
      todo.channelId === channelId &&
      todo.action === action &&
      !completed.has(todo.id),
  );
};

export const markChatGuideTodosDone = (
  queryClient: QueryClient,
  spaceId: string,
  channelId: string,
) =>
  markSpaceGuideTodosDone(
    queryClient,
    spaceId,
    pendingGuideTodos(
      queryClient.getQueryData<APISpaceGuide>(spaceGuideQueryKey(spaceId)),
      channelId,
      SpaceGuideTodoAction.Chat,
    ).map((todo) => todo.id),
  );
