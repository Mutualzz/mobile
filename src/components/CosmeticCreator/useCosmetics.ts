import { useAppStore } from "@hooks/useStores";
import type {
  APICosmetic,
  APICosmeticAsset,
  APIEquippedCosmetics,
  CosmeticKind,
  Snowflake,
} from "@mutualzz/types";
import type { CosmeticDraft } from "@stores/CosmeticCreator.store";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

export interface CosmeticImageFile {
  uri: string;
  mimeType: string;
  name: string;
}

interface MyCosmeticsResponse {
  cosmetics: APICosmetic[];
  saved: APICosmetic[];
}

const COSMETICS_QUERY_KEY = ["cosmetics"] as const;
const LIBRARY_PAGE_SIZE = 30;

export type CosmeticLibrarySort = "popular" | "new";

interface CosmeticLibraryPage {
  cosmetics: APICosmetic[];
  hasMore: boolean;
}

export const useCosmeticLibrary = (
  kind: CosmeticKind,
  query: string,
  sort: CosmeticLibrarySort,
) => {
  const app = useAppStore();

  return useInfiniteQuery({
    queryKey: [...COSMETICS_QUERY_KEY, "library", kind, query, sort],
    queryFn: ({ pageParam }) =>
      app.rest.get<CosmeticLibraryPage>("/cosmetics/library", {
        kind,
        sort,
        limit: LIBRARY_PAGE_SIZE,
        offset: pageParam,
        ...(query ? { query } : {}),
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.length * LIBRARY_PAGE_SIZE : undefined,
    enabled: !!app.account,
    staleTime: 60_000,
  });
};

export type EquipValue = Snowflake | null | "main";

export const useMyCosmetics = () => {
  const app = useAppStore();

  return useQuery({
    queryKey: [...COSMETICS_QUERY_KEY, "mine"],
    queryFn: () => app.rest.get<MyCosmeticsResponse>("/@me/cosmetics"),
  });
};

export const useCosmeticActions = () => {
  const app = useAppStore();
  const queryClient = useQueryClient();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: COSMETICS_QUERY_KEY });

  const remember = (cosmetic: APICosmetic) => {
    app.cosmetics.upsert(cosmetic);
    void invalidate();
    return cosmetic;
  };

  const toBody = (draft: CosmeticDraft) => ({
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    spec: draft.spec,
  });

  return {
    create: async (draft: CosmeticDraft) =>
      remember(
        await app.rest.post<APICosmetic>("/@me/cosmetics", {
          kind: draft.kind,
          ...toBody(draft),
        }),
      ),
    update: async (cosmeticId: Snowflake, draft: CosmeticDraft) =>
      remember(
        await app.rest.patch<APICosmetic>(
          `/@me/cosmetics/${cosmeticId}`,
          toBody(draft),
        ),
      ),
    remove: async (cosmeticId: Snowflake) => {
      await app.rest.delete(`/@me/cosmetics/${cosmeticId}`);
      app.cosmetics.remove(cosmeticId);
      await invalidate();
    },
    publish: async (cosmeticId: Snowflake) =>
      remember(
        await app.rest.put<APICosmetic>(`/@me/cosmetics/${cosmeticId}/publish`),
      ),
    unpublish: async (cosmeticId: Snowflake) =>
      remember(
        await app.rest.delete<APICosmetic>(
          `/@me/cosmetics/${cosmeticId}/publish`,
        ),
      ),
    uploadImage: async (kind: CosmeticKind, file: CosmeticImageFile) => {
      const formData = new FormData();
      formData.append("kind", kind);
      formData.append("file", {
        uri: file.uri,
        type: file.mimeType,
        name: file.name,
      } as unknown as Blob);
      return app.rest.postFormData<APICosmeticAsset>(
        "/@me/cosmetics/assets",
        formData,
      );
    },
    save: async (cosmeticId: Snowflake) => {
      await app.rest.put(`/@me/cosmetics/saved/${cosmeticId}`);
      await invalidate();
    },
    remix: async (cosmeticId: Snowflake) =>
      remember(
        await app.rest.post<APICosmetic>(`/cosmetics/${cosmeticId}/remix`),
      ),
    unsave: async (cosmeticId: Snowflake) => {
      await app.rest.delete(`/@me/cosmetics/saved/${cosmeticId}`);
      await invalidate();
    },
    equip: async (
      kind: CosmeticKind,
      value: EquipValue,
      spaceId: Snowflake | null,
    ) => {
      const path = spaceId
        ? `/@me/cosmetics/equipped/spaces/${spaceId}`
        : "/@me/cosmetics/equipped";
      await app.rest.put<{ equippedCosmetics: APIEquippedCosmetics | null }>(
        path,
        { [kind]: value },
      );
    },
  };
};

export interface EquippedState {
  effectiveId: Snowflake | null;
  usingMain: boolean;
  noneHere: boolean;
}

export const useEquippedState = (
  kind: CosmeticKind,
  spaceId: Snowflake | null,
): EquippedState => {
  const app = useAppStore();
  const accountId = app.account?.id;
  const mainId = accountId
    ? (app.users.get(accountId)?.equippedCosmetics?.[kind] ?? null)
    : null;

  if (!spaceId || !accountId)
    return { effectiveId: mainId, usingMain: true, noneHere: false };

  const memberCosmetics =
    app.spaces.get(spaceId)?.members.get(accountId)?.equippedCosmetics ?? null;

  if (memberCosmetics && kind in memberCosmetics) {
    const overrideId = memberCosmetics[kind] ?? null;
    return {
      effectiveId: overrideId,
      usingMain: false,
      noneHere: overrideId === null,
    };
  }

  return { effectiveId: mainId, usingMain: true, noneHere: false };
};
