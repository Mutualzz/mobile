import { MinecraftAvatar } from "@components/Minecraft/MinecraftAvatar";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useBridgeDetail } from "@hooks/useBridgeInventory";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { type BridgeKnownPlayer, knownPlayersQueryKey } from "@mutualzz/client";
import { InputDefault } from "@mutualzz/ui-native";
import type { BridgeOnlinePlayer } from "@stores/BridgeChat.store";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { MagnifyingGlassIcon } from "phosphor-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { BridgeServerCard } from "./BridgeServerCard";
import { usePlayerActionsPage } from "./PlayerActionsPage";

const KNOWN_PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 300;
const PLAYER_AVATAR_SIZE = 28;
const OFFLINE_OPACITY = 0.5;
const LOAD_MORE_DISTANCE = 200;

const PlayerAvatar = observer(({ player }: { player: BridgeOnlinePlayer }) => {
  const app = useAppStore();
  const linked =
    player.linkedUser?.id != null ? app.users.get(player.linkedUser.id) : null;

  return linked ? (
    <UserAvatar user={linked} size={PLAYER_AVATAR_SIZE} />
  ) : (
    <MinecraftAvatar
      uuid={player.uuid}
      name={player.name}
      size={PLAYER_AVATAR_SIZE}
    />
  );
});

const knownToPlayer = (known: BridgeKnownPlayer): BridgeOnlinePlayer => ({
  uuid: known.minecraftUuid,
  name: known.minecraftName,
  serverId: known.servers[0] ?? "",
  linkedUser: null,
});

const BridgePlayersPage = observer(({ bridgeId }: { bridgeId: string }) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const openPlayerActions = usePlayerActionsPage();
  const { data: bridge } = useBridgeDetail(bridgeId);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const spaceId = bridge?.spaceId;
  const me = spaceId ? app.spaces.get(spaceId)?.members.me : null;
  const canSeeOffline =
    !!me?.hasMinecraftPermission("ManageMinecraftInventories") ||
    !!me?.hasMinecraftPermission("BanMinecraftPlayers");
  const rawPlayers = app.bridgeChat.playersFor(bridgeId);

  useEffect(() => {
    const timer = setTimeout(
      () => setSearch(searchInput.trim()),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [searchInput]);

  const visiblePlayers = useMemo(() => {
    const needle = search.toLowerCase();
    const sorted = [...rawPlayers].sort((first, second) =>
      first.name.localeCompare(second.name),
    );
    return needle
      ? sorted.filter((player) => player.name.toLowerCase().includes(needle))
      : sorted;
  }, [rawPlayers, search]);

  const knownQuery = useInfiniteQuery({
    queryKey: [...knownPlayersQueryKey(bridgeId), search],
    queryFn: ({ pageParam }) =>
      app.rest.get<{
        players: BridgeKnownPlayer[];
        hasMore: boolean;
        total: number;
      }>(`/spaces/${spaceId}/bridge/inventories`, {
        offline: "true",
        limit: KNOWN_PAGE_SIZE,
        offset: pageParam,
        ...(search ? { q: search } : {}),
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.length * KNOWN_PAGE_SIZE : undefined,
    enabled: canSeeOffline,
  });

  const offlineTotal = knownQuery.data?.pages[0]?.total ?? 0;

  const offlinePlayers = useMemo(() => {
    const onlineUuids = new Set(
      rawPlayers.map((player) => player.uuid.toLowerCase()),
    );
    return (knownQuery.data?.pages ?? [])
      .flatMap((page) => page.players)
      .filter((known) => !onlineUuids.has(known.minecraftUuid.toLowerCase()));
  }, [knownQuery.data, rawPlayers]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const nearEnd =
      layoutMeasurement.height + contentOffset.y >=
      contentSize.height - LOAD_MORE_DISTANCE;
    if (nearEnd && knownQuery.hasNextPage && !knownQuery.isFetchingNextPage)
      void knownQuery.fetchNextPage();
  };

  const playerDetails = (player: BridgeOnlinePlayer, lastSeenAt?: string) =>
    [
      player.linkedUser
        ? t("minecraftBridge.linkedMutualzz", {
            name: player.linkedUser.globalName || player.linkedUser.username,
          })
        : null,
      lastSeenAt
        ? t("minecraftBridge.playersLastSeen", {
            time: new Date(lastSeenAt).toLocaleString(),
          })
        : null,
    ]
      .filter(Boolean)
      .join(" · ") || undefined;

  const openActions = (
    player: BridgeOnlinePlayer,
    options: { lastSeenAt?: string; isKickSupported: boolean },
  ) =>
    openPlayerActions({
      player,
      bridgeId,
      spaceId,
      isKickSupported: options.isKickSupported,
      lastSeenAt: options.lastSeenAt,
    });

  return (
    <SheetPage scrollable={false}>
      <View style={styles.body}>
        <InputDefault
          value={searchInput}
          onChangeText={setSearchInput}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={t("minecraftBridge.playersSearch")}
          startDecorator={<MagnifyingGlassIcon size={16} />}
        />
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={64}
        >
          <BridgeServerCard
            bridgeId={bridgeId}
            statuses={bridge?.serverStatuses ?? []}
          />
          <SheetSections>
            <SheetSection
              label={t("minecraftBridge.onlineCount", {
                count: visiblePlayers.length,
              })}
            >
              {visiblePlayers.length === 0 ? (
                <SheetRow
                  label={
                    search
                      ? t("minecraftBridge.playersNoResults")
                      : t("minecraftBridge.onlineNone")
                  }
                />
              ) : (
                visiblePlayers.map((player) => (
                  <SheetRow
                    key={player.uuid}
                    label={player.name}
                    description={playerDetails(player)}
                    start={<PlayerAvatar player={player} />}
                    caret
                    onPress={() =>
                      openActions(player, {
                        isKickSupported:
                          bridge?.moderationServers?.includes(
                            player.serverId,
                          ) ?? false,
                      })
                    }
                  />
                ))
              )}
            </SheetSection>
            {offlinePlayers.length > 0 ? (
              <SheetSection
                label={t("minecraftBridge.offlineCount", {
                  count: offlineTotal,
                })}
              >
                {offlinePlayers.map((known) => {
                  const player = knownToPlayer(known);
                  return (
                    <View
                      key={`offline:${known.minecraftUuid}`}
                      style={styles.offline}
                    >
                      <SheetRow
                        label={player.name}
                        description={playerDetails(player, known.lastSeenAt)}
                        start={<PlayerAvatar player={player} />}
                        caret
                        onPress={() =>
                          openActions(player, {
                            lastSeenAt: known.lastSeenAt,
                            isKickSupported: false,
                          })
                        }
                      />
                    </View>
                  );
                })}
              </SheetSection>
            ) : null}
          </SheetSections>
        </ScrollView>
      </View>
    </SheetPage>
  );
});

export function useBridgePlayersSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("settings");

  return useCallback(
    (bridgeId: string) =>
      show(<BridgePlayersPage bridgeId={bridgeId} />, {
        key: `bridge-players-${bridgeId}`,
        title: t("minecraftBridge.playersTitle"),
        size: "tall",
      }),
    [show, t],
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  offline: {
    opacity: OFFLINE_OPACITY,
  },
});
