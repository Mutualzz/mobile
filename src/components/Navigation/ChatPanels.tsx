import { useLatestRef } from "@hooks/useLatestRef";
import { useChatChrome } from "@contexts/ChatChrome.context";
import {
  ChatPanelsContext,
  type ChatPanelsContextValue,
} from "@contexts/ChatPanels.context";
import { useAppStore } from "@hooks/useStores";
import { extractColors } from "@mutualzz/ui-core";
import { hasOpenSheets, useTheme } from "@mutualzz/ui-native";
import type { ChatPanel, ChatPanelScope } from "@stores/App.store";
import { useFocusEffect, useNavigation } from "expo-router";
import { reaction } from "mobx";
import { observer } from "mobx-react-lite";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  BackHandler,
  Keyboard,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  type GestureType,
} from "react-native-gesture-handler";
import Animated, {
  clamp,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import {
  ACCESSIBILITY_FOCUS_DELAY_MS,
  ACTIVE_X,
  CARD_HAIRLINE_OPACITY,
  FAIL_Y,
  FLICK_VELOCITY,
  getPanelWidth,
  PROJECTION_SECONDS,
  SPRING,
} from "./chatPanels.constants";

interface Props extends PropsWithChildren {
  scope: ChatPanelScope;
  leftPanel: ReactNode;
  rightPanel?: ReactNode;
  rightEnabled?: boolean;
  onRightPanelPrefetch?: () => void;
  initialPanel?: ChatPanel;
  onPanelChange?: (panel: ChatPanel) => void;
}

function offsetForPanel(
  panel: ChatPanel,
  panelWidth: number,
  rightEnabled: boolean,
) {
  if (panel === "channels") return panelWidth;
  if (panel === "members" && rightEnabled) return -panelWidth;
  return 0;
}

function dismissKeyboard() {
  Keyboard.dismiss();
}

export const ChatPanels = observer(
  ({
    scope,
    leftPanel,
    rightPanel,
    rightEnabled = false,
    onRightPanelPrefetch,
    initialPanel,
    onPanelChange,
    children,
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const navigation = useNavigation();
    const chatChrome = useChatChrome();
    const hubVisibility = chatChrome?.hubVisibility;
    const { width: windowWidth } = useWindowDimensions();
    const panelWidth = getPanelWidth(windowWidth);
    const committedPanel = app.chatPanels[scope];
    const reduceMotion = app.settings?.reducedMotion
      ? ReduceMotion.Always
      : ReduceMotion.System;
    const embossed = Boolean(app.settings?.preferEmbossed);

    const lastCommittedRef = useRef<ChatPanel>(initialPanel ?? committedPanel);
    const offset = useSharedValue(
      offsetForPanel(lastCommittedRef.current, panelWidth, rightEnabled),
    );
    const startOffset = useSharedValue(0);
    const rightPrefetched = useSharedValue(false);
    const drivesChrome = useSharedValue(false);
    const panGestureRef = useRef<GestureType | undefined>(undefined);
    const backOverrideRef = useRef<(() => void) | null>(null);
    const onPanelChangeRef = useRef(onPanelChange);
    const onRightPanelPrefetchRef = useRef(onRightPanelPrefetch);
    const [hasBackOverride, setHasBackOverride] = useState(false);
    const [focused, setFocused] = useState(false);
    const [rightMounted, setRightMounted] = useState(false);
    const headerButtonRef = useRef<View | null>(null);
    const panelFocusTargetRef = useRef<View | null>(null);
    const leftPanelContentRef = useRef<View | null>(null);
    const membersButtonRef = useRef<View | null>(null);
    const membersFocusTargetRef = useRef<View | null>(null);
    const rightPanelContentRef = useRef<View | null>(null);
    const previousPanelRef = useRef<ChatPanel>(committedPanel);
    const wasFocusedRef = useRef(false);
    const showRightPanel =
      rightEnabled &&
      Boolean(rightPanel) &&
      (rightMounted || committedPanel === "members");
    const rightPanelShownRef = useLatestRef(showRightPanel);
    const pendingMembersSpringRef = useRef(false);

    const registerHeaderButton = useCallback((node: View | null) => {
      headerButtonRef.current = node;
    }, []);

    const registerPanelFocusTarget = useCallback((node: View | null) => {
      panelFocusTargetRef.current = node;
    }, []);

    const registerMembersButton = useCallback((node: View | null) => {
      membersButtonRef.current = node;
    }, []);

    const registerMembersFocusTarget = useCallback((node: View | null) => {
      membersFocusTargetRef.current = node;
    }, []);

    useEffect(() => {
      const previousPanel = previousPanelRef.current;
      const wasFocused = wasFocusedRef.current;
      previousPanelRef.current = committedPanel;
      wasFocusedRef.current = focused;
      if (!focused || !wasFocused || previousPanel === committedPanel) return;

      let focusTarget: View | null = null;
      if (committedPanel === "channels") {
        focusTarget =
          panelFocusTargetRef.current ?? leftPanelContentRef.current;
      } else if (committedPanel === "members") {
        focusTarget =
          membersFocusTargetRef.current ?? rightPanelContentRef.current;
      } else if (previousPanel === "channels") {
        focusTarget = headerButtonRef.current;
      } else if (previousPanel === "members") {
        focusTarget = membersButtonRef.current ?? headerButtonRef.current;
      }
      if (!focusTarget) return;

      const timeout = setTimeout(() => {
        AccessibilityInfo.sendAccessibilityEvent(focusTarget, "focus");
      }, ACCESSIBILITY_FOCUS_DELAY_MS);

      return () => clearTimeout(timeout);
    }, [committedPanel, focused]);

    useEffect(() => {
      onPanelChangeRef.current = onPanelChange;
    }, [onPanelChange]);

    useEffect(() => {
      onRightPanelPrefetchRef.current = onRightPanelPrefetch;
    }, [onRightPanelPrefetch]);

    const prefetchRightPanel = useCallback(() => {
      setRightMounted(true);
      onRightPanelPrefetchRef.current?.();
    }, []);

    const requestPanel = useCallback(
      (panel: ChatPanel) => {
        app.setChatPanel(scope, panel);
        onPanelChangeRef.current?.(panel);
      },
      [app, scope],
    );

    const commitFromGesture = useCallback(
      (panel: ChatPanel) => {
        if (panel === "members" && !rightEnabled) {
          lastCommittedRef.current = "chat";
          offset.value = withSpring(0, { ...SPRING, reduceMotion });
          requestPanel("chat");
          return;
        }
        lastCommittedRef.current = panel;
        requestPanel(panel);
      },
      [requestPanel, rightEnabled, offset, reduceMotion],
    );

    const registerBackOverride = useCallback((handler: () => void) => {
      backOverrideRef.current = handler;
      setHasBackOverride(true);
      return () => {
        if (backOverrideRef.current !== handler) return;
        backOverrideRef.current = null;
        setHasBackOverride(false);
      };
    }, []);

    const handleBackPress = useCallback(() => {
      if (!navigation.isFocused()) return false;
      if (hasOpenSheets()) return false;
      if (app.mode !== scope) return false;

      const panel = app.chatPanels[scope];
      if (panel === "channels") return false;

      const backOverride = backOverrideRef.current;
      if (backOverride) {
        backOverride();
        return true;
      }

      requestPanel(panel === "members" ? "chat" : "channels");
      return true;
    }, [app, scope, navigation, requestPanel]);

    useEffect(
      () =>
        reaction(
          () => app.chatPanels[scope],
          (panel) => {
            if (panel === "members" && !rightEnabled) {
              app.setChatPanel(scope, "chat");
              return;
            }
            if (panel === lastCommittedRef.current) return;
            lastCommittedRef.current = panel;
            if (panel === "members" && !rightPanelShownRef.current) {
              pendingMembersSpringRef.current = true;
              return;
            }
            pendingMembersSpringRef.current = false;
            offset.value = withSpring(
              offsetForPanel(panel, panelWidth, rightEnabled),
              { ...SPRING, reduceMotion },
            );
          },
        ),
      [
        app,
        scope,
        offset,
        panelWidth,
        rightEnabled,
        reduceMotion,
        rightPanelShownRef,
      ],
    );

    useEffect(() => {
      offset.value = offsetForPanel(lastCommittedRef.current, panelWidth, true);
    }, [offset, panelWidth]);

    useEffect(() => {
      if (rightEnabled) return;
      setRightMounted(false);
      pendingMembersSpringRef.current = false;
      const membersCommitted =
        lastCommittedRef.current === "members" ||
        app.chatPanels[scope] === "members";
      if (membersCommitted) {
        lastCommittedRef.current = "chat";
        offset.value = 0;
        app.setChatPanel(scope, "chat");
        return;
      }
      if (offset.value >= 0) return;
      const committedOffset = offsetForPanel(
        lastCommittedRef.current,
        panelWidth,
        false,
      );
      offset.value = 0;
      if (committedOffset > 0) {
        offset.value = withSpring(committedOffset, { ...SPRING, reduceMotion });
      }
    }, [rightEnabled, app, scope, offset, panelWidth, reduceMotion]);

    useEffect(() => {
      if (committedPanel !== "members" || !rightEnabled) return;
      setRightMounted(true);
      if (!pendingMembersSpringRef.current) return;
      pendingMembersSpringRef.current = false;
      offset.value = withSpring(-panelWidth, { ...SPRING, reduceMotion });
    }, [committedPanel, rightEnabled, offset, panelWidth, reduceMotion]);

    useFocusEffect(
      useCallback(() => {
        setFocused(true);
        drivesChrome.value = true;
        const unregisterChatDriver = chatChrome?.registerChatDriver();
        if (hubVisibility && panelWidth > 0) {
          hubVisibility.value = clamp(offset.value / panelWidth, 0, 1);
        }
        const subscription = BackHandler.addEventListener(
          "hardwareBackPress",
          handleBackPress,
        );

        return () => {
          setFocused(false);
          drivesChrome.value = false;
          unregisterChatDriver?.();
          subscription.remove();
        };
      }, [
        chatChrome,
        hubVisibility,
        drivesChrome,
        offset,
        panelWidth,
        handleBackPress,
      ]),
    );

    useAnimatedReaction(
      () => offset.value,
      (currentOffset) => {
        if (!drivesChrome.value || !hubVisibility || panelWidth <= 0) return;
        hubVisibility.value = clamp(currentOffset / panelWidth, 0, 1);
      },
      [hubVisibility, panelWidth],
    );

    const panEnabled =
      focused &&
      !app.railReordering &&
      !(hasBackOverride && committedPanel === "chat");

    const panGesture = useMemo(() => {
      const rangeMin =
        committedPanel === "channels"
          ? 0
          : committedPanel === "members" || rightEnabled
            ? -panelWidth
            : 0;
      const rangeMax = committedPanel === "members" ? 0 : panelWidth;
      const stops = [rangeMin, 0, rangeMax];
      const startsFromChat = committedPanel === "chat";
      const prefetchesRight = startsFromChat && rightEnabled;

      const gesture = Gesture.Pan()
        .withRef(panGestureRef)
        .enabled(panEnabled)
        .failOffsetY([-FAIL_Y, FAIL_Y]);

      if (committedPanel === "channels") {
        gesture.activeOffsetX(-ACTIVE_X).failOffsetX(ACTIVE_X);
      } else if (committedPanel === "members") {
        gesture.activeOffsetX(ACTIVE_X).failOffsetX(-ACTIVE_X);
      } else if (rightEnabled) {
        gesture.activeOffsetX([-ACTIVE_X, ACTIVE_X]);
      } else {
        gesture.activeOffsetX(ACTIVE_X).failOffsetX(-ACTIVE_X);
      }

      return gesture
        .onStart(() => {
          "worklet";
          startOffset.value = offset.value;
          rightPrefetched.value = false;
          if (startsFromChat) scheduleOnRN(dismissKeyboard);
        })
        .onUpdate((event) => {
          "worklet";
          const nextOffset = clamp(
            startOffset.value + event.translationX,
            rangeMin,
            rangeMax,
          );
          offset.value = nextOffset;
          if (prefetchesRight && !rightPrefetched.value && nextOffset < 0) {
            rightPrefetched.value = true;
            scheduleOnRN(prefetchRightPanel);
          }
        })
        .onEnd((event) => {
          "worklet";
          const currentOffset = offset.value;
          const velocityX = event.velocityX;
          let target: number;

          if (Math.abs(velocityX) > FLICK_VELOCITY) {
            target = velocityX > 0 ? rangeMax : rangeMin;
            for (let i = 0; i < stops.length; i++) {
              const stop = stops[i];
              const isAhead =
                velocityX > 0
                  ? stop > currentOffset && stop < target
                  : stop < currentOffset && stop > target;
              if (isAhead) target = stop;
            }
          } else {
            const projected = clamp(
              currentOffset + velocityX * PROJECTION_SECONDS,
              rangeMin,
              rangeMax,
            );
            target = stops[0];
            for (let i = 1; i < stops.length; i++) {
              if (
                Math.abs(stops[i] - projected) < Math.abs(target - projected)
              ) {
                target = stops[i];
              }
            }
          }

          offset.value = withSpring(target, {
            ...SPRING,
            velocity: velocityX,
            reduceMotion,
          });

          const targetPanel: ChatPanel =
            target > 0 ? "channels" : target < 0 ? "members" : "chat";
          scheduleOnRN(commitFromGesture, targetPanel);
        });
    }, [
      committedPanel,
      rightEnabled,
      panEnabled,
      panelWidth,
      reduceMotion,
      offset,
      startOffset,
      rightPrefetched,
      commitFromGesture,
      prefetchRightPanel,
    ]);

    const leftClipStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: offset.value - panelWidth }],
    }));

    const leftContentStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: panelWidth - offset.value }],
    }));

    const rightClipStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: offset.value + panelWidth }],
    }));

    const rightContentStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: -panelWidth - offset.value }],
    }));

    const cardStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: offset.value }],
    }));

    const hairlineStyle = useAnimatedStyle(() => ({
      opacity:
        panelWidth > 0
          ? CARD_HAIRLINE_OPACITY *
            (1 - Math.min(1, Math.abs(offset.value) / panelWidth))
          : 0,
    }));

    const showChat = useCallback(() => requestPanel("chat"), [requestPanel]);

    const contextValue = useMemo<ChatPanelsContextValue>(
      () => ({
        scope,
        panGestureRef,
        registerBackOverride,
        registerHeaderButton,
        registerPanelFocusTarget,
        registerMembersButton,
        registerMembersFocusTarget,
        showChat,
      }),
      [
        scope,
        showChat,
        registerBackOverride,
        registerHeaderButton,
        registerPanelFocusTarget,
        registerMembersButton,
        registerMembersFocusTarget,
      ],
    );

    const panelOpen = committedPanel !== "chat";
    const leftOpen = committedPanel === "channels";
    const rightOpen = committedPanel === "members" && rightEnabled;
    const hairlineColor =
      extractColors(theme.typography.colors.muted)?.[0] ??
      theme.typography.colors.muted;

    return (
      <ChatPanelsContext.Provider value={contextValue}>
        <GestureDetector gesture={panGesture}>
          <View style={styles.root} collapsable={false}>
            <Animated.View
              style={[styles.leftClip, { width: panelWidth }, leftClipStyle]}
              accessibilityElementsHidden={!leftOpen}
              accessibilityViewIsModal={leftOpen}
              importantForAccessibility={
                leftOpen ? "auto" : "no-hide-descendants"
              }
              onAccessibilityEscape={
                leftOpen ? () => requestPanel("chat") : undefined
              }
            >
              <Animated.View style={[styles.fill, leftContentStyle]}>
                <View
                  ref={leftPanelContentRef}
                  style={styles.fill}
                  collapsable={false}
                >
                  {leftPanel}
                </View>
              </Animated.View>
            </Animated.View>

            {showRightPanel ? (
              <Animated.View
                style={[
                  styles.rightClip,
                  { width: panelWidth },
                  rightClipStyle,
                ]}
                accessibilityElementsHidden={!rightOpen}
                accessibilityViewIsModal={rightOpen}
                importantForAccessibility={
                  rightOpen ? "auto" : "no-hide-descendants"
                }
                onAccessibilityEscape={
                  rightOpen ? () => requestPanel("chat") : undefined
                }
              >
                <Animated.View style={[styles.fill, rightContentStyle]}>
                  <View
                    ref={rightPanelContentRef}
                    style={styles.fill}
                    collapsable={false}
                  >
                    {rightPanel}
                  </View>
                </Animated.View>
              </Animated.View>
            ) : null}

            <Animated.View
              style={[styles.fill, cardStyle]}
              pointerEvents={panelOpen ? "none" : "auto"}
            >
              <View
                style={styles.fill}
                accessibilityElementsHidden={panelOpen}
                importantForAccessibility={
                  panelOpen ? "no-hide-descendants" : "auto"
                }
              >
                {children}
              </View>
              {!embossed && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.hairline,
                    { backgroundColor: hairlineColor },
                    hairlineStyle,
                  ]}
                />
              )}
              {!embossed && showRightPanel && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.rightHairline,
                    { backgroundColor: hairlineColor },
                    hairlineStyle,
                  ]}
                />
              )}
            </Animated.View>
          </View>
        </GestureDetector>
      </ChatPanelsContext.Provider>
    );
  },
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fill: {
    flex: 1,
  },
  leftClip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    overflow: "hidden",
  },
  rightClip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    overflow: "hidden",
  },
  hairline: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: -1,
    width: 1,
  },
  rightHairline: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: -1,
    width: 1,
  },
});
