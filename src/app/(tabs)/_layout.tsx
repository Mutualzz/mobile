import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { SPRING } from "@components/Navigation/chatPanels.constants";
import TabBar from "@components/Tabs/TabBar";
import { UserBar } from "@components/User/UserBar";
import {
  ChatChromeContext,
  type ChatChromeContextValue,
} from "@contexts/ChatChrome.context";
import { useTrackLastRoute } from "@hooks/useTrackLastRoute";
import { useKeyboardOpen } from "@hooks/useKeyboardOffset";
import { useAppStore } from "@hooks/useStores";
import { Box } from "@mutualzz/ui-native";
import {
  getUserBarHeight,
  shouldShowVoiceUserBarPill,
  TAB_BAR_VERTICAL_GAP,
  useIsTabBarHidden,
} from "@utils/layout";
import { Redirect } from "expo-router";
import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { StyleSheet } from "react-native";
import { useKeyboardContext } from "react-native-keyboard-controller";
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const AppLayout = () => {
  const app = useAppStore();
  const insets = useSafeAreaInsets();
  const hideTabBar = useIsTabBarHidden();
  const keyboardOpen = useKeyboardOpen();
  const hideChrome = hideTabBar || keyboardOpen;
  const keyboardProgress = useKeyboardContext().reanimated.progress;
  const reduceMotion = app.settings?.reducedMotion
    ? ReduceMotion.Always
    : ReduceMotion.System;
  const hiddenOffset =
    getUserBarHeight(shouldShowVoiceUserBarPill(app.voice)) +
    Math.max(insets.bottom, 12) +
    TAB_BAR_VERTICAL_GAP;
  useTrackLastRoute();

  const hubVisibility = useSharedValue(hideTabBar ? 0 : 1);
  const routeVisibility = useSharedValue(hideTabBar ? 0 : 1);
  const swipeVisibility = useSharedValue<number | null>(null);
  const shownVisibility = useSharedValue(hideTabBar ? 0 : 1);
  const handoffStart = useSharedValue(hideTabBar ? 0 : 1);
  const handoffProgress = useSharedValue(1);
  const chatDriving = useSharedValue(false);
  const chatDriverId = useSharedValue(0);
  const chatDriverCountRef = useRef(0);

  useEffect(() => {
    routeVisibility.value = hideTabBar ? 0 : 1;
  }, [hideTabBar, routeVisibility]);

  useAnimatedReaction(
    () => {
      const progress = handoffProgress.value;
      if (chatDriving.value) {
        return {
          source: `chat:${chatDriverId.value}`,
          target: hubVisibility.value,
          progress,
        };
      }
      if (swipeVisibility.value !== null) {
        return { source: "swipe", target: swipeVisibility.value, progress };
      }
      return {
        source: `route:${routeVisibility.value}`,
        target: routeVisibility.value,
        progress,
      };
    },
    (current, previous) => {
      if (previous && current.source !== previous.source) {
        if (current.source === "swipe" && shownVisibility.value < 0.01) {
          handoffStart.value = 0;
          handoffProgress.value = 1;
          shownVisibility.value = current.target;
          return;
        }
        handoffStart.value = shownVisibility.value;
        handoffProgress.value = 0;
        handoffProgress.value = withSpring(1, { ...SPRING, reduceMotion });
        return;
      }
      shownVisibility.value =
        handoffStart.value +
        (current.target - handoffStart.value) * current.progress;
    },
    [reduceMotion],
  );

  const registerChatDriver = useCallback(() => {
    chatDriverCountRef.current += 1;
    chatDriverId.value += 1;
    chatDriving.value = true;
    return () => {
      chatDriverCountRef.current = Math.max(0, chatDriverCountRef.current - 1);
      chatDriving.value = chatDriverCountRef.current > 0;
    };
  }, [chatDriverId, chatDriving]);

  const chatChrome = useMemo<ChatChromeContextValue>(
    () => ({ hubVisibility, swipeVisibility, registerChatDriver }),
    [hubVisibility, swipeVisibility, registerChatDriver],
  );

  const chromeStyle = useAnimatedStyle(() => {
    const visibility = shownVisibility.value * (1 - keyboardProgress.value);
    return {
      opacity: interpolate(visibility, [0, 0.6], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: (1 - visibility) * hiddenOffset }],
    };
  });

  if (!app.token) return <Redirect href="/login" />;

  return (
    <ChatChromeContext.Provider value={chatChrome}>
      <SheetHostBootstrap id="tabs" priority={0}>
        <Tabs>
          <Box style={{ flex: 1 }}>
            <TabSlot style={{ flex: 1 }} />
          </Box>

          <TabList
            style={{
              position: "absolute",
              width: 0,
              height: 0,
              opacity: 0,
            }}
          >
            <TabTrigger name="spaces" href="/spaces" />
            <TabTrigger name="feed" href="/feed" />
            <TabTrigger name="@me" href="/@me" />
          </TabList>

          <Animated.View
            pointerEvents={hideChrome ? "none" : "box-none"}
            style={[styles.chrome, chromeStyle]}
          >
            <TabBar>
              <UserBar />
            </TabBar>
          </Animated.View>
        </Tabs>
      </SheetHostBootstrap>
    </ChatChromeContext.Provider>
  );
};

const styles = StyleSheet.create({
  chrome: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
});

export default observer(AppLayout);
