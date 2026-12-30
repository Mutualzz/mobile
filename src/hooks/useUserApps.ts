import { useAppStore } from "@hooks/useStores";
import type { APIUserApp } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";

export const USER_APPS_QUERY_KEY = ["user-apps"];

export const useUserApps = () => {
  const app = useAppStore();

  return useQuery({
    queryKey: USER_APPS_QUERY_KEY,
    queryFn: () => app.rest.get<APIUserApp[]>("/@me/apps"),
    enabled: !!app.token,
  });
};
