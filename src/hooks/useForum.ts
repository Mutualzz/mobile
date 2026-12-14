import { useAppStore } from "@hooks/useStores";
import type { APIForum, Snowflake } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";
import { forumQueryKey } from "@utils/forums";

export const useForum = (channelId: Snowflake | null | undefined) => {
  const app = useAppStore();
  return useQuery({
    queryKey: forumQueryKey(channelId ?? ""),
    queryFn: () => app.rest.get<APIForum>(`/channels/${channelId}/forum`),
    enabled: !!channelId,
    staleTime: 5 * 60_000,
  });
};
