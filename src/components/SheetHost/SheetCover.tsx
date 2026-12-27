import { useLatestRef } from "@hooks/useLatestRef";
import { useAppStore } from "@hooks/useStores";
import {
  SheetSurfaceFill,
  useSheetSurface,
  useTheme,
} from "@mutualzz/ui-native";
import { useSheetKeyboardHeight, useSheetMaxHeight } from "@utils/sheet";
import { observer } from "mobx-react-lite";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

const SCRIM_COLOR = "rgba(0,0,0,0.5)";
const PANEL_RADIUS = 24;
const HANDLE_AREA_HEIGHT = 20;
const HEADER_DRAG_HEIGHT = 48;
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 800;
const DRAG_ACTIVATION = 10;
const TALL_RATIO = 0.8;
const MOVE_TIMING = {
  duration: 420,
  easing: Easing.bezier(0.32, 0.72, 0, 1),
};

interface SheetCoverProps {
  visible: boolean;
  full: boolean;
  dismissible: boolean;
  onClose: () => void;
  onBack: () => void;
  onExited: () => void;
  panels?: ReactNode;
  children: ReactNode;
}

export const SheetCover = observer(function SheetCover({
  visible,
  full,
  dismissible,
  onClose,
  onBack,
  onExited,
  panels,
  children,
}: SheetCoverProps) {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("common");
  const insets = useSafeAreaInsets();
  const { color: surfaceColor } = useSheetSurface();
  const keyboardHeight = useSheetKeyboardHeight();
  const systemReducedMotion = useReducedMotion();
  const reducedMotion =
    Boolean(app.settings?.reducedMotion) || systemReducedMotion;
  const [opened, setOpened] = useState(false);
  const [containerHeight, setContainerHeight] = useState(0);
  const enteredRef = useRef(false);
  const callbacksRef = useLatestRef({ onBack, onExited });
  const expansion = useSharedValue(full ? 1 : 0);
  const offset = useSharedValue(0);

  if (visible && !opened) setOpened(true);

  const bottomInset = Platform.OS === "android" ? insets.bottom : 0;
  const tallHeight = Math.min(
    containerHeight,
    useSheetMaxHeight(TALL_RATIO) + HANDLE_AREA_HEIGHT + bottomInset,
  );
  const targetHeight = full ? containerHeight : tallHeight;
  const dragZoneHeight =
    (full ? insets.top : HANDLE_AREA_HEIGHT) + HEADER_DRAG_HEIGHT;

  const finishExit = useCallback(
    () => callbacksRef.current.onExited(),
    [callbacksRef],
  );

  useEffect(() => {
    if (!opened || visible) return;
    if (reducedMotion || !enteredRef.current) {
      finishExit();
      return;
    }
    offset.value = withTiming(targetHeight, MOVE_TIMING, () => {
      "worklet";
      scheduleOnRN(finishExit);
    });
  }, [finishExit, offset, opened, reducedMotion, targetHeight, visible]);

  useLayoutEffect(() => {
    const target = full ? 1 : 0;
    expansion.value =
      reducedMotion || !enteredRef.current
        ? target
        : withTiming(target, MOVE_TIMING);
  }, [expansion, full, reducedMotion]);

  useEffect(() => {
    if (!visible || Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        callbacksRef.current.onBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, [callbacksRef, visible]);

  const handleContainerLayout = (event: LayoutChangeEvent) => {
    const nextHeight = Math.round(event.nativeEvent.layout.height);
    if (nextHeight <= 0) return;
    setContainerHeight(nextHeight);
    if (enteredRef.current) return;
    enteredRef.current = true;
    if (reducedMotion) return;
    offset.value = nextHeight;
    offset.value = withTiming(0, MOVE_TIMING);
  };

  const dragGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(dismissible && visible)
        .hitSlop({ top: 0, height: dragZoneHeight })
        .activeOffsetY(DRAG_ACTIVATION)
        .failOffsetY(-DRAG_ACTIVATION)
        .failOffsetX([-DRAG_ACTIVATION * 2, DRAG_ACTIVATION * 2])
        .onUpdate((event) => {
          offset.value = Math.max(0, event.translationY);
        })
        .onEnd((event) => {
          if (
            event.translationY > DISMISS_DISTANCE ||
            event.velocityY > DISMISS_VELOCITY
          ) {
            scheduleOnRN(onClose);
            return;
          }
          offset.value = withTiming(0, MOVE_TIMING);
        }),
    [dismissible, dragZoneHeight, offset, onClose, visible],
  );

  const scrimStyle = useAnimatedStyle(
    () => ({
      opacity:
        containerHeight > 0
          ? interpolate(
              offset.value,
              [0, containerHeight],
              [1, 0],
              Extrapolation.CLAMP,
            )
          : 0,
    }),
    [containerHeight],
  );

  const panelStyle = useAnimatedStyle(() => {
    const radius = PANEL_RADIUS * (1 - expansion.value);
    return {
      height: interpolate(
        expansion.value,
        [0, 1],
        [tallHeight, containerHeight],
      ),
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      transform: [{ translateY: offset.value }],
    };
  }, [containerHeight, tallHeight]);

  const contentStyle = useAnimatedStyle(
    () => ({ paddingTop: insets.top * expansion.value }),
    [insets.top],
  );

  const handleStyle = useAnimatedStyle(() => ({
    height: HANDLE_AREA_HEIGHT * (1 - expansion.value),
    opacity: 1 - expansion.value,
  }));

  if (!opened) return null;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={visible ? "auto" : "none"}
      accessibilityViewIsModal
      onLayout={handleContainerLayout}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t("close")}
          onPress={dismissible ? onClose : undefined}
        />
      </Animated.View>
      {containerHeight > 0 ? (
        <GestureDetector gesture={dragGesture}>
          <Animated.View
            style={[
              styles.panel,
              { backgroundColor: surfaceColor },
              panelStyle,
            ]}
          >
            <SheetSurfaceFill withBase={false} />
            <Animated.View
              style={[
                styles.content,
                { paddingBottom: bottomInset },
                contentStyle,
              ]}
            >
              <Animated.View style={[styles.handleArea, handleStyle]}>
                <View
                  style={[
                    styles.handle,
                    { backgroundColor: theme.typography.colors.muted },
                  ]}
                />
              </Animated.View>
              {children}
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      ) : null}
      <View
        pointerEvents="box-none"
        style={[
          StyleSheet.absoluteFill,
          { bottom: Platform.OS === "ios" ? keyboardHeight : 0 },
        ]}
      >
        {panels}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: SCRIM_COLOR,
  },
  panel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  content: {
    flex: 1,
  },
  handleArea: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    opacity: 0.5,
  },
});
