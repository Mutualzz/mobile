import { BridgeChatView } from "@components/Bridge/BridgeChatView";
import { ChannelContentPane } from "@components/Channel/ChannelContentPane";
import { ChannelList } from "@components/Channel/ChannelList/ChannelList";
import { NsfwLockedNotice } from "@components/NsfwLockedNotice";
import { MemberListPanel } from "@components/MemberList/MemberListPanel";
import { ChatPanels } from "@components/Navigation/ChatPanels";
import { SpaceLockdownOverlay } from "@components/Space/SpaceLockdownOverlay";
import { SpaceLockdownGuard } from "@components/Space/SpaceLockdownGuard";
import { spaceSettingsHref } from "@components/Space/sheet/SpaceSettingsNavContent";
import { SpacesSidebar } from "@components/Space/SpacesSidebar";
import { SpaceOnboardingFlow } from "@components/SpaceOnboarding/SpaceOnboardingFlow";
import { onboardingPreview } from "@components/SpaceOnboarding/onboardingPreview";
import { getLiveOnboardingSession } from "@components/SpaceOnboarding/onboardingSession";
import { useTrackGuideChannelView } from "@components/SpaceGuide/useSpaceGuide";
import { useSpaceOnboardingGate } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { useVoiceSheet } from "@components/Voice/VoiceSheetPage";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { Box } from "@mutualzz/ui-native";
import type { ChatPanel } from "@stores/App.store";
import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  usePathname,
  useRouter,
} from "expo-router";
import { runInAction } from "mobx";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useRef } from "react";

const SpacesDrawerLayout = () => {
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const router = useRouter();
  const navigation = useNavigation();
  const activeSpace = app.spaces.active;
  const onboardingGate = useSpaceOnboardingGate(activeSpace);
  const onboardingSession = activeSpace
    ? (onboardingGate.preview?.session ??
      getLiveOnboardingSession(activeSpace.id))
    : null;
  const showOnboarding =
    !!activeSpace && !!onboardingGate.onboarding && !!onboardingSession;
  const pathname = usePathname();
  const openVoiceSheet = useVoiceSheet();
  const { spaceId, channelId, bridgeId, voice } = useLocalSearchParams<{
    spaceId?: string;
    channelId?: string;
    bridgeId?: string;
    voice?: string;
  }>();
  useTrackGuideChannelView(
    activeSpace,
    showOnboarding ? null : (channelId ?? null),
  );
  const onBridgeRoute = pathname.includes("/bridges/") || Boolean(bridgeId);
  const lastSyncedChannelIdRef = useRef<string | undefined>(undefined);
  const syncedSpaceIdRef = useRef<string | undefined>(undefined);
  const resolvingChannelIdRef = useRef<string | undefined>(undefined);
  const panelRouteKeyRef = useRef<string | undefined>(undefined);
  const channelFromRoute = channelId ? app.channels.get(channelId) : undefined;
  const spaceFromRoute = spaceId ? app.spaces.get(spaceId) : undefined;
  const panelRouteKey = bridgeId
    ? `bridge:${bridgeId}`
    : channelId
      ? `channel:${channelId}`
      : spaceId
        ? `space:${spaceId}`
        : undefined;
  const panelChannel = channelId ? channelFromRoute : app.channels.active;
  const listChannel = panelChannel?.isThread
    ? (panelChannel.parent ?? undefined)
    : panelChannel;
  const membersChannel =
    !bridgeId &&
    listChannel?.spaceId &&
    (listChannel.type === ChannelType.Text || listChannel.isForum)
      ? listChannel
      : undefined;
  const membersSpaceId = membersChannel?.spaceId;
  const membersChannelId = membersChannel?.id;
  const routePanel: ChatPanel | undefined = panelRouteKey
    ? channelId || bridgeId
      ? "chat"
      : "channels"
    : undefined;

  useEffect(() => {
    return () => {
      if (app.mode === "spaces") app.resetMode();
    };
  }, [app]);

  const navigateToFallbackSpace = useCallback(() => {
    const activeSpaceId = app.spaces.activeId;
    const fallbackSpaceId =
      activeSpaceId && app.spaces.has(activeSpaceId)
        ? activeSpaceId
        : (app.spaces.mostRecentSpace ?? app.spaces.all[0])?.id;
    if (fallbackSpaceId) router.navigate(`/spaces/${fallbackSpaceId}`);
    else router.replace("/spaces");
  }, [app, router]);

  const syncSpaceAndChannel = useCallback(() => {
    if (!navigation.isFocused()) return;
    if (app.mode !== "spaces") app.setMode("spaces");

    if (onBridgeRoute) {
      lastSyncedChannelIdRef.current = undefined;
      syncedSpaceIdRef.current = undefined;
      resolvingChannelIdRef.current = undefined;
      const bridgeSpaceId =
        spaceId ??
        (bridgeId ? app.bridgeChat.spaceIdByBridge.get(bridgeId) : undefined);
      if (bridgeSpaceId) {
        app.spaces.setActive(bridgeSpaceId);
      }
      return;
    }

    if (channelId) {
      syncedSpaceIdRef.current = undefined;

      if (lastSyncedChannelIdRef.current === channelId) {
        const routeChannel = app.channels.get(channelId);
        if (routeChannel) {
          if (
            app.channels.activeId === channelId &&
            app.spaces.activeId === routeChannel.spaceId
          ) {
            return;
          }
        } else {
          if (!app.token) return;

          lastSyncedChannelIdRef.current = undefined;
          navigateToFallbackSpace();
          return;
        }
      }

      const channel = app.channels.get(channelId);
      if (channel?.isThread && channel.parentId) {
        lastSyncedChannelIdRef.current = undefined;
        router.replace(`/spaces/channel/${channel.parentId}`);
        router.push(`/spaces/thread/${channel.id}`);
        return;
      }
      if (channel) {
        lastSyncedChannelIdRef.current = channelId;
        resolvingChannelIdRef.current = undefined;
        const channelSpaceId = channel.spaceId;

        if (channelSpaceId && channelSpaceId !== app.spaces.activeId) {
          app.spaces.setActive(channelSpaceId);
        }
        if (channelSpaceId) app.spaces.setMostRecentSpace(channelSpaceId);

        app.channels.setActive(channelId);

        if (channelSpaceId) {
          app.channels.setMostRecentChannelForSpace(channelSpaceId, channelId);
          runInAction(() =>
            app.gateway.onChannelOpen(channelSpaceId, channelId),
          );
        }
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
          navigateToFallbackSpace();
        });
      }
      return;
    }

    lastSyncedChannelIdRef.current = undefined;
    resolvingChannelIdRef.current = undefined;

    if (!spaceId) return;

    if (syncedSpaceIdRef.current === spaceId) {
      const activeSpaceId = app.spaces.activeId;
      const activeSpaceMovedOn =
        !!activeSpaceId &&
        activeSpaceId !== spaceId &&
        app.spaces.has(activeSpaceId);
      const routeSpaceRemoved = !app.spaces.has(spaceId);

      if (activeSpaceMovedOn || routeSpaceRemoved) {
        if (!app.token) return;

        syncedSpaceIdRef.current = undefined;
        if (activeSpaceMovedOn) {
          app.spaces.setMostRecentSpace(activeSpaceId);
          router.navigate(`/spaces/${activeSpaceId}`);
        } else {
          router.replace("/spaces");
        }
        return;
      }
    }

    if (app.spaces.has(spaceId)) syncedSpaceIdRef.current = spaceId;
    else if (app.isGatewayReady) return;

    if (spaceId !== app.spaces.activeId) {
      app.spaces.setActive(spaceId);
      app.spaces.setMostRecentSpace(spaceId);
    }

    if (app.channels.active?.spaceId !== spaceId) {
      app.channels.setPreferredActive();
    }
  }, [
    spaceId,
    channelId,
    bridgeId,
    onBridgeRoute,
    app,
    navigation,
    router,
    navigateToFallbackSpace,
  ]);

  useEffect(() => {
    syncSpaceAndChannel();
  }, [syncSpaceAndChannel, channelFromRoute?.id, spaceFromRoute?.id]);

  useFocusEffect(
    useCallback(() => {
      syncSpaceAndChannel();
    }, [syncSpaceAndChannel]),
  );

  useEffect(() => {
    if (voice !== "1" || !channelFromRoute) return;
    router.setParams({ voice: undefined });
    if (channelFromRoute.isVoiceChannel) openVoiceSheet(channelFromRoute.id);
  }, [channelFromRoute, openVoiceSheet, router, voice]);

  useEffect(() => {
    if (!routePanel || panelRouteKeyRef.current === panelRouteKey) return;
    panelRouteKeyRef.current = panelRouteKey;
    app.setChatPanel("spaces", routePanel);
  }, [app, panelRouteKey, routePanel]);

  const activeSpaceId = activeSpace?.id;
  useEffect(() => {
    if (
      onboardingPreview.active &&
      onboardingPreview.active.spaceId !== activeSpaceId
    )
      onboardingPreview.cancel();
  }, [activeSpaceId]);

  const exitOnboardingPreview = useCallback(() => {
    if (!activeSpaceId) return;
    onboardingPreview.exit();
    navigate(spaceSettingsHref(activeSpaceId, "onboarding"));
  }, [activeSpaceId, navigate]);

  const onboardingSpaceId = showOnboarding ? activeSpace?.id : undefined;
  useEffect(() => {
    if (onboardingSpaceId) app.setChatPanel("spaces", "chat");
  }, [app, onboardingSpaceId]);

  const handlePanelChange = useCallback(
    (panel: ChatPanel) => {
      if (panel !== "chat" || bridgeId) return;

      if (app.channels.active?.spaceId !== app.spaces.activeId) {
        app.channels.setPreferredActive();
      }
      const activeChannel = app.channels.active;
      if (!activeChannel?.spaceId || activeChannel.id === channelId) return;

      navigate(`/spaces/channel/${activeChannel.id}`);
    },
    [app, bridgeId, channelId, navigate],
  );

  const prefetchMembers = useCallback(() => {
    if (!membersSpaceId || !membersChannelId) return;
    app.gateway.ensureMemberList(membersSpaceId, membersChannelId);
  }, [app, membersSpaceId, membersChannelId]);

  return (
    <ChatPanels
      scope="spaces"
      initialPanel={routePanel}
      onPanelChange={handlePanelChange}
      rightEnabled={
        Boolean(membersChannel) && !activeSpace?.isNsfwLocked && !showOnboarding
      }
      onRightPanelPrefetch={prefetchMembers}
      rightPanel={
        membersChannel ? (
          <Box style={{ flex: 1, position: "relative" }}>
            <MemberListPanel channel={membersChannel} />
            {activeSpace && (
              <SpaceLockdownOverlay space={activeSpace} showMessage={false} />
            )}
          </Box>
        ) : null
      }
      leftPanel={
        <Box
          style={{
            flex: 1,
            flexDirection: "row",
          }}
        >
          <SpacesSidebar />
          <Box style={{ flex: 1, position: "relative" }}>
            {activeSpace?.isNsfwLocked ? (
              <NsfwLockedNotice kind="space" compact />
            ) : showOnboarding &&
              activeSpace &&
              onboardingGate.onboarding &&
              onboardingSession ? (
              <SpaceOnboardingFlow
                space={activeSpace}
                onboarding={onboardingGate.onboarding}
                session={onboardingSession}
                preview={!!onboardingGate.preview}
                showSplash={false}
                onExitPreview={exitOnboardingPreview}
              />
            ) : (
              <ChannelList />
            )}
            {activeSpace && (
              <SpaceLockdownOverlay space={activeSpace} showMessage={false} />
            )}
          </Box>
        </Box>
      }
    >
      <Box style={{ flex: 1, position: "relative" }}>
        {bridgeId ? (
          <BridgeChatView
            bridgeId={bridgeId}
            returnToSpaceId={
              spaceId ??
              app.bridgeChat.spaceIdByBridge.get(bridgeId) ??
              activeSpace?.id
            }
          />
        ) : showOnboarding &&
          activeSpace &&
          onboardingGate.onboarding &&
          onboardingSession ? (
          <SpaceOnboardingFlow
            space={activeSpace}
            onboarding={onboardingGate.onboarding}
            session={onboardingSession}
            preview={!!onboardingGate.preview}
            onExitPreview={exitOnboardingPreview}
          />
        ) : (
          <ChannelContentPane />
        )}
        {activeSpace && <SpaceLockdownOverlay space={activeSpace} />}
        <SpaceLockdownGuard />
      </Box>
    </ChatPanels>
  );
};

export default observer(SpacesDrawerLayout);
