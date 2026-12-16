import { useAppStore } from "@hooks/useStores";
import type { APITopExpressions } from "@mutualzz/types";
import { useQuery } from "@tanstack/react-query";

const NO_TOP_EXPRESSIONS: APITopExpressions = { emojis: [], stickers: [] };

export const useTopExpressions = (spaceId: string | null | undefined) => {
  const app = useAppStore();

  const { data } = useQuery({
    queryKey: ["top-expressions", spaceId],
    enabled: !!spaceId,
    queryFn: () =>
      app.rest.get<APITopExpressions>("/expressions/top", {
        spaceId: spaceId!,
      }),
  });

  return data ?? NO_TOP_EXPRESSIONS;
};
