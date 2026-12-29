import { useAppStore } from "@hooks/useStores";
import type { APIChannelCommands } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

const COMMANDS_STALE_MS = 30_000;

export const useChannelCommands = (
  channel: Channel | null,
  enabled: boolean,
) => {
  const app = useAppStore();
  const { language } = useTranslation().i18n;

  return useQuery({
    queryKey: ["channel-commands", channel?.id, language],
    queryFn: () =>
      app.rest.get<APIChannelCommands>(
        `/channels/${channel?.id}/commands?locale=${language}`,
      ),
    enabled: enabled && !!channel,
    staleTime: COMMANDS_STALE_MS,
  });
};
