import { useAppStore } from "@hooks/useStores";
import type { APISpaceMember, APISpaceRules } from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery } from "@tanstack/react-query";

export const spaceRulesQueryKey = (spaceId: string) => ["space-rules", spaceId];

export const useSpaceRules = (spaceId: string, enabled = true) => {
  const app = useAppStore();
  return useQuery({
    queryKey: spaceRulesQueryKey(spaceId),
    queryFn: () => app.rest.get<APISpaceRules>(`/spaces/${spaceId}/rules`),
    enabled,
    staleTime: 60_000,
  });
};

export const useAcceptSpaceRules = (space: Space) => {
  const app = useAppStore();
  return useMutation({
    mutationKey: ["space-rules-accept", space.id],
    mutationFn: () =>
      app.rest.put<APISpaceMember>(
        `/spaces/${space.id}/members/@me/screening`,
        {},
      ),
    onSuccess: () => space.members.me?.markRulesAccepted(),
  });
};
