import { useAppStore } from "@hooks/useStores";
import type { Space } from "@stores/objects/Space";
import { useQuery } from "@tanstack/react-query";

export const spaceVanityQueryKey = (spaceId: string) => [
  "space-vanity-info",
  spaceId,
];

export const useSpaceVanity = (space: Space) => {
  const app = useAppStore();

  return useQuery({
    queryKey: spaceVanityQueryKey(space.id),
    queryFn: async () => {
      const ack = await app.gateway.getSpaceVanity(space.id);
      if (!ack.ok) throw new Error(ack.message);
      return {
        uses: ack.uses,
        application: ack.application,
        canReapplyAt: ack.canReapplyAt,
      };
    },
  });
};
