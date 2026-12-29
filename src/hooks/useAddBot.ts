import { useBotInstall } from "@hooks/useBotInstall";
import { useLinkNavigation } from "@hooks/useLinkNavigation";
import type { Snowflake } from "@mutualzz/types";

export const useAddBot = (botId: Snowflake, enabled: boolean) => {
  const { openBotInvite } = useLinkNavigation();
  const { isSuccess } = useBotInstall(botId, { enabled });

  return {
    canAddBot: enabled && isSuccess,
    openAddPage: () => void openBotInvite({ client_id: botId }),
  };
};
