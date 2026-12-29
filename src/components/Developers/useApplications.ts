import { APPLICATIONS_QUERY_KEY } from "@components/UserSettings/ApplicationIcon";
import { useAppStore } from "@hooks/useStores";
import type { APIApplication } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";

export const useApplications = () => {
  const app = useAppStore();

  return useQuery({
    queryKey: APPLICATIONS_QUERY_KEY,
    queryFn: () => app.rest.get<APIApplication[]>("/applications/@me"),
  });
};
