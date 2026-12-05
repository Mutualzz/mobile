import { useAppStore } from "@hooks/useStores";
import type { APITheme, ThemeStyle, ThemeType } from "@mutualzz/types";
import { useInfiniteQuery } from "@tanstack/react-query";

export type ThemeLibrarySort = "popular" | "new";

export interface ThemeLibraryFilters {
  query: string;
  type?: ThemeType;
  style?: ThemeStyle;
  sort: ThemeLibrarySort;
}

interface ThemeLibraryPage {
  themes: APITheme[];
  hasMore: boolean;
}

export const THEME_LIBRARY_QUERY_KEY = ["themes", "library"] as const;
const PAGE_SIZE = 30;

export function useThemeLibrary(filters: ThemeLibraryFilters) {
  const app = useAppStore();

  return useInfiniteQuery({
    queryKey: [...THEME_LIBRARY_QUERY_KEY, filters],
    queryFn: ({ pageParam }) =>
      app.rest.get<ThemeLibraryPage>("/themes/library", {
        limit: PAGE_SIZE,
        offset: pageParam,
        sort: filters.sort,
        ...(filters.query ? { query: filters.query } : {}),
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.style ? { style: filters.style } : {}),
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.length * PAGE_SIZE : undefined,
    enabled: !!app.account,
    staleTime: 60_000,
  });
}

export function useThemeLibraryActions() {
  const app = useAppStore();

  const refreshLibrary = () =>
    app.queryClient.invalidateQueries({ queryKey: THEME_LIBRARY_QUERY_KEY });

  const themePath = (theme: { id: string; spaceId?: string | null }) =>
    theme.spaceId
      ? `/spaces/${theme.spaceId}/themes/${theme.id}`
      : `/@me/themes/${theme.id}`;

  return {
    save: async (themeId: string) => {
      await app.rest.put(`/@me/themes/saved/${themeId}`);
      const theme = await app.rest.get<APITheme>(`/themes/${themeId}`);
      app.themes.addSaved(theme);
      await refreshLibrary();
    },
    unsave: async (themeId: string) => {
      await app.rest.delete(`/@me/themes/saved/${themeId}`);
      app.themes.removeSaved(themeId);
      await refreshLibrary();
    },
    remix: async (themeId: string, spaceId?: string | null) => {
      const remix = await app.rest.post<APITheme>(
        `/themes/${themeId}/remix`,
        spaceId ? { spaceId } : {},
      );
      app.themes.add(remix);
      await refreshLibrary();
      return remix;
    },
    publish: async (theme: { id: string; spaceId?: string | null }) => {
      const updated = await app.rest.put<APITheme>(
        `${themePath(theme)}/publish`,
      );
      app.themes.update(updated);
      await refreshLibrary();
      return updated;
    },
    unpublish: async (theme: { id: string; spaceId?: string | null }) => {
      const updated = await app.rest.delete<APITheme>(
        `${themePath(theme)}/publish`,
      );
      app.themes.update(updated);
      await refreshLibrary();
      return updated;
    },
  };
}
