import { DMContentPane } from "@components/DMChannel/DMContentPane";
import { DMGroupMemberPanel } from "@components/DMChannel/DMGroupMemberPanel";
import { MeDrawerContent } from "@components/DMChannel/MeDrawerContent";
import { ChatPanels } from "@components/Navigation/ChatPanels";
import { SpacesSidebar } from "@components/Space/SpacesSidebar";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useBridgeListSync } from "@hooks/useBridgeListSync";
import { useMePathname } from "@hooks/useMePathname";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { Box } from "@mutualzz/ui-native";
import type { ChatPanel } from "@stores/App.store";
import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from "expo-router";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useRef } from "react";

const MeLayout = () => {
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const router = useRouter();
  const navigation = useNavigation();
  const pathname = useMePathname();
  const bridgesQuery = useBridgeListSync();
  const { channelId } = useLocalSearchParams<{
    channelId?: string;
  }>();
  const lastSyncedChannelIdRef = useRef<string | undefined>(undefined);
  const resolvingChannelIdRef = useRef<string | undefined>(undefined);
  const panelRouteKeyRef = useRef<string | undefined>(undefined);
  const channelFromRoute = channelId ? app.channels.get(channelId) : undefined;
  const onBridgeRoute = pathname.includes("/@me/bridges/");
  const onFriendsRoute = pathname === "/@me/friends";
  const panelRouteKey = channelId
    ? `channel:${channelId}`
    : onFriendsRoute
      ? "friends"
      : "hub";
  const panelChannel = channelId ? channelFromRoute : app.channels.active;
  const groupChannel =
    !onBridgeRoute &&
    !onFriendsRoute &&
    panelChannel &&
    !panelChannel.spaceId &&
    panelChannel.type === ChannelType.GroupDM
      ? panelChannel
      : undefined;
  const routePanel: ChatPanel | undefined = onBridgeRoute
    ? undefined
    : channelId || onFriendsRoute
      ? "chat"
      : "channels";

  useEffect(() => {
    return () => {
      if (app.mode === "@me") app.resetMode();
    };
  }, [app]);

  useEffect(() => {
    if (!onBridgeRoute) return;

    const bridgeId = pathname.match(/\/@me\/bridges\/([^/]+)/)?.[1];
    if (!bridgeId) {
      const space = app.spaces.mostRecentSpace ?? app.spaces.all[0];
      if (space) {
        app.spaces.setSidebarTab(space.id, "bridges");
        navigate(`/spaces/${space.id}`, { replace: true });
      }
      return;
    }

    const spaceId =
      app.bridgeChat.spaceIdByBridge.get(bridgeId) ??
      bridgesQuery.data?.find((bridge) => bridge.id === bridgeId)?.spaceId;

    if (!spaceId) {
      if (!bridgesQuery.isPending) navigate("/@me");
      return;
    }

    app.spaces.setSidebarTab(spaceId, "bridges");
    navigate(`/spaces/bridges/${bridgeId}`, { replace: true });
  }, [
    onBridgeRoute,
    pathname,
    app,
    navigate,
    bridgesQuery.data,
    bridgesQuery.isPending,
  ]);

  const syncDM = useCallback(() => {
    if (onBridgeRoute || !navigation.isFocused()) return;
    if (app.mode !== "@me") app.setMode("@me");

    if (onFriendsRoute) {
      lastSyncedChannelIdRef.current = undefined;
      resolvingChannelIdRef.current = undefined;
      app.spaces.setActive("@me");
      return;
    }

    if (channelId) {
      if (
        lastSyncedChannelIdRef.current === channelId &&
        app.channels.activeId === channelId &&
        !app.spaces.activeId
      ) {
        return;
      }

      const channel = app.channels.get(channelId);
      if (channel) {
        lastSyncedChannelIdRef.current = channelId;
        resolvingChannelIdRef.current = undefined;
        app.spaces.unsetActive();
        app.channels.setActive(channelId);
        app.channels.setMostRecentChannelForSpace("@me", channelId);
        return;
      }

      if (resolvingChannelIdRef.current !== channelId) {
        resolvingChannelIdRef.current = channelId;
        void app.channels.resolve(channelId).catch(() => {
          if (resolvingChannelIdRef.current !== channelId) return;
          resolvingChannelIdRef.current = undefined;
          if (!app.token || !app.isGatewayReady || !navigation.isFocused()) {
            return;
          }
          router.navigate("/@me");
        });
      }
      return;
    }

    lastSyncedChannelIdRef.current = undefined;
    resolvingChannelIdRef.current = undefined;
    app.spaces.setActive("@me");
    if (!app.channels.active || app.channels.active.spaceId) {
      app.channels.setPreferredActive();
    }
  }, [channelId, onBridgeRoute, onFriendsRoute, app, navigation, router]);

  useEffect(() => {
    syncDM();
  }, [syncDM, channelFromRoute?.id]);

  useFocusEffect(
    useCallback(() => {
      syncDM();
    }, [syncDM]),
  );

  useEffect(() => {
    if (!routePanel || panelRouteKeyRef.current === panelRouteKey) return;
    panelRouteKeyRef.current = panelRouteKey;
    app.setChatPanel("@me", routePanel);
  }, [app, panelRouteKey, routePanel]);

  const handlePanelChange = useCallback(
    (panel: ChatPanel) => {
      if (panel !== "chat" || onBridgeRoute || onFriendsRoute) return;

      if (!app.channels.active || app.channels.active.spaceId) {
        app.channels.setPreferredActive();
      }
      const activeChannel = app.channels.active;
      if (!activeChannel || activeChannel.spaceId) return;
      if (activeChannel.id === channelId) return;

      navigate(`/@me/${activeChannel.id}`);
    },
    [app, onBridgeRoute, onFriendsRoute, channelId, navigate],
  );

  return (
    <ChatPanels
      scope="@me"
      initialPanel={routePanel}
      onPanelChange={handlePanelChange}
      rightEnabled={Boolean(groupChannel)}
      rightPanel={
        groupChannel ? <DMGroupMemberPanel channel={groupChannel} /> : null
      }
      leftPanel={
        <Box
          style={{
            flex: 1,
            flexDirection: "row",
          }}
        >
          <SpacesSidebar />
          <Box style={{ flex: 1, minWidth: 0 }}>
            <MeDrawerContent />
          </Box>
        </Box>
      }
    >
      <DMContentPane />
    </ChatPanels>
  );
};

export default observer(MeLayout);
