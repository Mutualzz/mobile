import { useAppStore } from "@hooks/useStores";
import {
  type APIApplicationBot,
  type APIUser,
  HttpException,
  HttpStatusCode,
  type Snowflake,
} from "@mutualzz/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export const useApplicationBot = (applicationId: Snowflake) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const queryKey = ["application-bot", applicationId];

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      try {
        return await app.rest.get<APIApplicationBot>(
          `/applications/${applicationId}/bot`,
        );
      } catch (error) {
        if (
          error instanceof HttpException &&
          error.status === HttpStatusCode.NotFound
        )
          return null;
        throw error;
      }
    },
  });

  return {
    bot: query.data,
    error: query.error,
    isLoading: query.isLoading,
    setBot: (bot: APIApplicationBot) =>
      queryClient.setQueryData<APIApplicationBot>(queryKey, bot),
  };
};

export const useApplicationBotUser = (
  applicationId: Snowflake,
  enabled: boolean,
) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const queryKey = ["application-bot-user", applicationId];

  const query = useQuery({
    queryKey,
    queryFn: () =>
      app.rest.get<APIUser>(`/applications/${applicationId}/bot/user`),
    enabled,
  });

  return {
    botUser: query.data,
    error: query.error,
    setBotUser: (botUser: APIUser) =>
      queryClient.setQueryData<APIUser>(queryKey, botUser),
  };
};
