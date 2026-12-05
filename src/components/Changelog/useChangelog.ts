import { useAppStore } from "@hooks/useStores";
import type { APIChangelog, Snowflake } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";

export const changelogQueryKey = (changelogId: Snowflake | null) =>
  ["changelog", changelogId] as const;

export const useChangelog = (changelogId: Snowflake | null, enabled = true) => {
  const app = useAppStore();

  return useQuery({
    queryKey: changelogQueryKey(changelogId),
    queryFn: () => app.rest.get<APIChangelog>(`/changelogs/${changelogId}`),
    enabled: enabled && !!changelogId,
    staleTime: 5 * 60_000,
    retry: false,
  });
};
