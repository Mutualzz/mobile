import { useAppStore } from "@hooks/useStores";
import type { APIApplicationInstall, Snowflake } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";

interface Options {
  enabled?: boolean;
  staleTime?: number;
}

export const botInstallQueryKey = (applicationId?: Snowflake) => [
  "bot-install",
  applicationId,
];

export const useBotInstall = (
  applicationId: Snowflake | undefined,
  { enabled = true, staleTime = 0 }: Options = {},
) => {
  const app = useAppStore();

  return useQuery({
    queryKey: botInstallQueryKey(applicationId),
    queryFn: () =>
      app.rest.get<APIApplicationInstall>(
        `/applications/${applicationId}/install`,
      ),
    enabled: enabled && !!app.token && !!applicationId,
    retry: false,
    staleTime,
  });
};
