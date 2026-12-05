import { Button } from "@components/Button";
import { CHANGELOG_PLATFORM } from "@components/Changelog/changelogPlatform";
import { ChangelogRow } from "@components/Changelog/ChangelogRow";
import { changelogQueryKey } from "@components/Changelog/useChangelog";
import { ListSkeleton } from "@components/Skeletons";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import type { APIChangelog } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { MOBILE_APP_VERSION } from "@utils/appVersion";
import type { Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet } from "react-native";

const PAGE_LIMIT = 25;

const WhatsNewSettings = () => {
  const { t } = useTranslation(["settings", "common"]);
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { navigate } = useAppNavigation();

  const [seenWatermark] = useState(
    () => app.settings?.lastSeenChangelogId ?? null,
  );

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["changelogs", CHANGELOG_PLATFORM, MOBILE_APP_VERSION],
      queryFn: ({ pageParam }) =>
        app.rest.get<APIChangelog[]>("/changelogs", {
          platform: CHANGELOG_PLATFORM,
          version: MOBILE_APP_VERSION,
          limit: PAGE_LIMIT,
          ...(pageParam ? { before: pageParam } : {}),
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) =>
        lastPage.length === PAGE_LIMIT
          ? lastPage[lastPage.length - 1].id
          : undefined,
    });

  const changelogs = data?.pages.flat() ?? [];

  const isNew = (changelog: APIChangelog) =>
    seenWatermark !== null && BigInt(changelog.id) > BigInt(seenWatermark);

  const openChangelog = (changelog: APIChangelog) => {
    queryClient.setQueryData(changelogQueryKey(changelog.id), changelog);
    navigate(`/settings/whats-new/${changelog.id}` as Href);
  };

  return (
    <SettingsScreen
      title={t("common:whatsNew.title")}
      subtitle={t("whatsNew.description")}
      contentStyle={styles.content}
    >
      <FlatList
        data={changelogs}
        keyExtractor={(changelog) => changelog.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <ChangelogRow
            changelog={item}
            newLabel={isNew(item) ? t("whatsNew.new") : undefined}
            onPress={() => openChangelog(item)}
          />
        )}
        ListHeaderComponent={
          isLoading ? (
            <ListSkeleton
              label={t("whatsNew.loading")}
              count={5}
              leading="icon"
              lines={2}
            />
          ) : null
        }
        ListEmptyComponent={
          !isLoading ? (
            <Typography level="body-sm" textColor="muted" style={styles.empty}>
              {t("whatsNew.empty")}
            </Typography>
          ) : null
        }
        ListFooterComponent={
          hasNextPage ? (
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              disabled={isFetchingNextPage}
              onPress={() => void fetchNextPage()}
              style={styles.loadMore}
            >
              {isFetchingNextPage
                ? t("whatsNew.loading")
                : t("whatsNew.loadMore")}
            </Button>
          ) : null
        }
      />
    </SettingsScreen>
  );
};

export default observer(WhatsNewSettings);

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  list: {
    padding: 10,
    paddingBottom: 32,
    gap: 2,
  },
  empty: {
    textAlign: "center",
    paddingVertical: 24,
    paddingHorizontal: 12,
  },
  loadMore: {
    alignSelf: "center",
    marginTop: 8,
  },
});
