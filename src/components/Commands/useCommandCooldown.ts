import { useRemainingSeconds } from "@hooks/useRemainingSeconds";
import { useAppStore } from "@hooks/useStores";
import type { APIApplicationCommand } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";

export const useCommandCooldown = (
  channel: Channel | null | undefined,
  command: APIApplicationCommand,
) => {
  const app = useAppStore();
  return useRemainingSeconds(
    channel ? app.commands.getCooldownEnd(channel, command.id) : 0,
  );
};
