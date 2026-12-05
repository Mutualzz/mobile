import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { type QueryClient, useQuery } from "@tanstack/react-query";

export const roleMemberCountsKey = (spaceId: Snowflake) => [
  "space-role-member-counts",
  spaceId,
];

export const roleMembersKey = (spaceId: Snowflake, roleId: Snowflake) => [
  "space-role-members",
  spaceId,
  roleId,
];

export const invalidateRoleMembers = async (
  queryClient: QueryClient,
  spaceId: Snowflake,
  roleId: Snowflake,
) => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: roleMemberCountsKey(spaceId) }),
    queryClient.invalidateQueries({
      queryKey: roleMembersKey(spaceId, roleId),
    }),
  ]);
};

export const useRoleMemberCounts = (spaceId: Snowflake) => {
  const app = useAppStore();

  return useQuery({
    queryKey: roleMemberCountsKey(spaceId),
    queryFn: () =>
      app.rest.get<Record<Snowflake, number>>(
        `/spaces/${spaceId}/roles/member-counts`,
      ),
  });
};
