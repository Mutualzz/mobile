import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { useAppStore } from "@hooks/useStores";
import { type APISpaceGuide, SpaceGuideTodoAction } from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  isSpaceGuideActive,
  markSpaceGuideTodosDone,
  pendingGuideTodos,
  spaceGuideQueryKey,
} from "./spaceGuide.utils";

export const useSpaceGuide = (spaceId: string, enabled = true) => {
  const app = useAppStore();
  return useQuery({
    queryKey: spaceGuideQueryKey(spaceId),
    queryFn: () => app.rest.get<APISpaceGuide>(`/spaces/${spaceId}/guide`),
    staleTime: 60_000,
    enabled,
  });
};

export const useActiveSpaceGuide = (space: Space | null | undefined) => {
  const onboardingQuery = useSpaceOnboarding(space?.id ?? "", !!space);
  const onboarding = onboardingQuery.data;
  const guideQuery = useSpaceGuide(
    space?.id ?? "",
    !!space && !!onboarding?.enabled,
  );
  const guide = guideQuery.data;
  return {
    onboarding,
    guide: isSpaceGuideActive(onboarding, guide) ? (guide ?? null) : null,
    loading: onboardingQuery.isLoading || guideQuery.isLoading,
  };
};

export const useTrackGuideChannelView = (
  space: Space | null | undefined,
  channelId: string | null | undefined,
) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { guide } = useActiveSpaceGuide(space);
  const spaceId = space?.id;
  const pendingIds = channelId
    ? pendingGuideTodos(
        guide ?? undefined,
        channelId,
        SpaceGuideTodoAction.View,
      )
        .map((todo) => todo.id)
        .join(",")
    : "";

  useEffect(() => {
    if (!spaceId || !pendingIds) return;
    const todoIds = pendingIds.split(",");
    markSpaceGuideTodosDone(queryClient, spaceId, todoIds);
    for (const todoId of todoIds)
      app.rest
        .put(`/spaces/${spaceId}/members/@me/guide/todos/${todoId}`)
        .catch(() =>
          queryClient.invalidateQueries({
            queryKey: spaceGuideQueryKey(spaceId),
          }),
        );
  }, [app, queryClient, spaceId, pendingIds]);
};
