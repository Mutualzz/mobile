import type { BridgeSummary } from "@app-types/bridge";
import { useAppStore } from "@hooks/useStores";
import { useQuery } from "@tanstack/react-query";

export function useBridgeListSync(enabled = true) {
  const app = useAppStore();

  return useQuery({
    queryKey: ["me", "bridges"],
    queryFn: async () => {
      const bridges = await app.rest.get<BridgeSummary[]>("/@me/bridges");
      app.bridgeChat.setUnreadFromList(bridges);
      return bridges;
    },
    staleTime: Infinity,
    enabled: enabled && Boolean(app.account),
  });
}
