import { Button } from "@components/Button";
import { ExploreSpaceCard } from "@components/Explore/ExploreSpaceCard";
import { IconButton } from "@components/IconButton";
import { Screen, ScreenHeader } from "@components/Screen/Screen";
import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceGameIcon } from "@components/Space/SpaceGameIcon";
import { SpaceTraitPill } from "@components/Space/SpaceTraitPill";
import {
  languageName,
  SPACE_LOCALE_NAMES,
} from "@components/SpaceSettings/profile/SpaceLanguageField";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import type { APIDiscoverableSpacesPage, APISpaceTrait } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { findOfficialGameById } from "@presence/remoteGameCatalog";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import {
  ArrowLeftIcon,
  CaretDownIcon,
  CompassIcon,
  MagnifyingGlassIcon,
  XIcon,
} from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";

const PAGE_SIZE = 24;
const SEARCH_DEBOUNCE_MS = 300;
const ANY_LANGUAGE = "any";
const sorts = ["members", "online", "newest"] as const;
type ExploreSort = (typeof sorts)[number];
type ExploreTab = "all" | "featured";

const ExploreScreen = () => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("space");
  const { back } = useAppNavigation();
  const openOptions = useSettingsOptionSheet();
  const [tab, setTab] = useState<ExploreTab>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<ExploreSort>("members");
  const [locale, setLocale] = useState<string | null>(null);
  const [trait, setTrait] = useState<APISpaceTrait | null>(null);
  const [gameId, setGameId] = useState<string | null>(null);

  useEffect(() => {
    const timeout = setTimeout(
      () => setDebouncedSearch(search.trim()),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timeout);
  }, [search]);

  const filters = {
    query: debouncedSearch || undefined,
    sort,
    locale: locale ?? undefined,
    trait: trait?.text,
    gameId: gameId ?? undefined,
    featured: tab === "featured" ? "true" : undefined,
  };

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["explore-spaces", filters],
    queryFn: ({ pageParam }) =>
      app.rest.get<APIDiscoverableSpacesPage>("/discovery/spaces", {
        ...Object.fromEntries(
          Object.entries(filters).filter(([, value]) => value !== undefined),
        ),
        offset: pageParam,
        limit: PAGE_SIZE,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce(
        (total, page) => total + page.spaces.length,
        0,
      );
      return loaded < lastPage.total && lastPage.spaces.length > 0
        ? loaded
        : undefined;
    },
  });

  const spaces = data?.pages.flatMap((page) => page.spaces) ?? [];
  const hasFilters = !!(debouncedSearch || locale || trait || gameId);
  const chipBackground = formatColor(theme.colors.neutral, {
    alpha: 10,
    format: "hexa",
  });

  const tabs: { key: ExploreTab; label: string }[] = [
    { key: "all", label: t("explore.sidebar.all") },
    { key: "featured", label: t("explore.sidebar.featured") },
  ];

  const openSort = () =>
    openOptions({
      key: "explore-sort",
      title: t("explore.sortLabel"),
      options: sorts.map((value) => ({
        value,
        label: t(`explore.sort.${value}`),
      })),
      selected: sort,
      onSelect: (value) => setSort(value as ExploreSort),
    });

  const openLanguage = () =>
    openOptions({
      key: "explore-language",
      title: t("explore.languageLabel"),
      size: "tall",
      options: [
        { value: ANY_LANGUAGE, label: t("explore.anyLanguage") },
        ...Object.keys(SPACE_LOCALE_NAMES)
          .map((code) => ({ value: code, label: languageName(code) }))
          .sort((first, second) => first.label.localeCompare(second.label)),
      ],
      selected: locale ?? ANY_LANGUAGE,
      onSelect: (value) => setLocale(value === ANY_LANGUAGE ? null : value),
    });

  const clearButton = (onPress: () => void) => (
    <IconButton
      size="sm"
      variant="plain"
      padding={4}
      accessibilityLabel={t("explore.clearFilter")}
      onPress={onPress}
    >
      <XIcon size={12} weight="bold" />
    </IconButton>
  );

  return (
    <SheetHostBootstrap id="explore" priority={1}>
      <Screen
        style={{
          flexDirection: "column",
          borderTopWidth: 0,
          borderBottomWidth: 0,
          borderLeftWidth: 0,
          borderRightWidth: 0,
        }}
      >
        <ScreenHeader
          style={{
            paddingHorizontal: 12,
            gap: 10,
            borderTopWidth: 0,
            borderBottomWidth: 0,
            borderLeftWidth: 0,
            borderRightWidth: 0,
          }}
        >
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            onPress={() => back()}
          >
            <ArrowLeftIcon
              size={22}
              weight="bold"
              color={theme.typography.colors.primary}
            />
          </Pressable>
          <CompassIcon
            size={22}
            weight="fill"
            color={theme.typography.colors.primary}
          />
          <Typography level="body-lg" weight="bold" style={{ flex: 1 }}>
            {tab === "featured"
              ? t("explore.featuredTitle")
              : t("explore.title")}
          </Typography>
        </ScreenHeader>

        <Box flexDirection="row" px={2}>
          {tabs.map((entry) => {
            const isActive = tab === entry.key;
            return (
              <Pressable
                key={entry.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => setTab(entry.key)}
                style={{
                  borderBottomWidth: 2,
                  borderBottomColor: isActive
                    ? theme.colors.primary
                    : "transparent",
                }}
              >
                <Box px={3} py={2.5}>
                  <Typography
                    level="body-sm"
                    weight={isActive ? "bold" : "normal"}
                    textColor={isActive ? undefined : "muted"}
                    style={
                      isActive ? { color: theme.colors.primary } : undefined
                    }
                  >
                    {entry.label}
                  </Typography>
                </Box>
              </Pressable>
            );
          })}
        </Box>

        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
          <Box p={3} pb={8} gap={3}>
            <Typography level="body-sm" textColor="muted">
              {tab === "featured"
                ? t("explore.featuredDescription")
                : t("explore.description")}
            </Typography>

            <InputDefault
              fullWidth
              value={search}
              onChangeText={setSearch}
              placeholder={t("explore.search")}
              accessibilityLabel={t("explore.search")}
              autoCapitalize="none"
              returnKeyType="search"
              startDecorator={
                <MagnifyingGlassIcon
                  size={16}
                  color={theme.typography.colors.muted}
                />
              }
            />

            <Box flexDirection="row" gap={2}>
              <Button
                size="sm"
                variant="soft"
                color="neutral"
                endDecorator={<CaretDownIcon size={12} weight="bold" />}
                accessibilityLabel={t("explore.sortLabel")}
                onPress={openSort}
              >
                {t(`explore.sort.${sort}`)}
              </Button>
              <Button
                size="sm"
                variant={locale ? "solid" : "soft"}
                color={locale ? "primary" : "neutral"}
                endDecorator={<CaretDownIcon size={12} weight="bold" />}
                accessibilityLabel={t("explore.languageLabel")}
                onPress={openLanguage}
              >
                {locale ? languageName(locale) : t("explore.anyLanguage")}
              </Button>
            </Box>

            {trait || gameId ? (
              <Box flexDirection="row" flexWrap="wrap" gap={1}>
                {trait ? (
                  <SpaceTraitPill
                    trait={trait}
                    endDecorator={clearButton(() => setTrait(null))}
                  />
                ) : null}
                {gameId ? (
                  <Box
                    flexDirection="row"
                    alignItems="center"
                    gap={1}
                    py={0.5}
                    pl={0.5}
                    pr={0.75}
                    style={{
                      borderRadius: 9999,
                      backgroundColor: chipBackground,
                    }}
                  >
                    <SpaceGameIcon gameId={gameId} size={22} />
                    <Typography level="body-sm" weight={500}>
                      {findOfficialGameById(gameId)?.name ?? gameId}
                    </Typography>
                    {clearButton(() => setGameId(null))}
                  </Box>
                ) : null}
              </Box>
            ) : null}

            {isFetching && spaces.length === 0 ? (
              <ListSkeleton label={t("explore.loading")} count={4} lines={3} />
            ) : null}

            {error ? (
              <Typography level="body-sm" color="danger">
                {error.message}
              </Typography>
            ) : null}

            {!isFetching && !error && spaces.length === 0 ? (
              <Box alignItems="center" gap={0.5} py={6}>
                <Typography level="body-md" weight="bold">
                  {hasFilters ? t("explore.noResults") : t("explore.empty")}
                </Typography>
                <Typography
                  level="body-sm"
                  textColor="muted"
                  style={{ textAlign: "center" }}
                >
                  {hasFilters
                    ? t("explore.noResultsHint")
                    : t("explore.emptyHint")}
                </Typography>
              </Box>
            ) : null}

            {spaces.map((space) => (
              <ExploreSpaceCard
                key={space.id}
                space={space}
                onSelectTrait={setTrait}
                onSelectGame={setGameId}
              />
            ))}

            {hasNextPage ? (
              <Button
                color="neutral"
                variant="soft"
                disabled={isFetchingNextPage}
                onPress={() => void fetchNextPage()}
              >
                {isFetchingNextPage
                  ? t("explore.loading")
                  : t("explore.loadMore")}
              </Button>
            ) : null}
          </Box>
        </ScrollView>
      </Screen>
    </SheetHostBootstrap>
  );
};

export default observer(ExploreScreen);
