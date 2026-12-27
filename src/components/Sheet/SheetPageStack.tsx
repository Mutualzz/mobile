import { useLatestRef } from "@hooks/useLatestRef";
import type {
  SheetPageEntry,
  SheetPageSize,
  SheetTransition,
} from "@components/Sheet/Sheet.types";
import { useAppStore } from "@hooks/useStores";
import { SheetSurfaceFill } from "@mutualzz/ui-native";
import { useSheetKeyboardRoom, useSheetMaxHeight } from "@utils/sheet";
import { observer } from "mobx-react-lite";
import {
  createRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type Text,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const PUSH_DURATION_MS = 280;
const POP_DURATION_MS = 240;
const FADE_DURATION_MS = 150;
const SLIDE_EASING = Easing.bezier(0.2, 0.9, 0.3, 1);
const BACK_PAGE_OFFSET_RATIO = 0.3;
const TALL_SHEET_RATIO = 0.8;
const BACK_PAGE_DIM = 0.4;
const EDGE_PAN_WIDTH = 20;
const EDGE_PAN_ACTIVE_OFFSET_X = 12;
const EDGE_PAN_FAIL_OFFSET_Y = 12;
const EDGE_PAN_COMPLETE_RATIO = 0.35;
const EDGE_PAN_COMPLETE_VELOCITY = 600;
const MEASURE_TIMEOUT_MS = 300;

type LayerRole = "top" | "front" | "back" | "measure" | "hidden";

type LayerMotion = "slide" | "fade";

type StackPhase =
  | { name: "idle" }
  | { name: "measuring"; transition: SheetTransition }
  | { name: "animating"; transition: SheetTransition; frozenHeight: number }
  | { name: "gesture"; frozenHeight: number };

const IDLE_PHASE: StackPhase = { name: "idle" };

interface SheetPageLayerProps {
  instanceId: number;
  role: LayerRole;
  motion: LayerMotion;
  size: SheetPageSize;
  maxHeight: number;
  tallHeight: number;
  fill: boolean;
  progress: SharedValue<number>;
  viewportWidth: SharedValue<number>;
  onMeasured: (instanceId: number, height: number) => void;
  onEscape: () => void;
  children: ReactNode;
}

function SheetPageLayer({
  instanceId,
  role,
  motion,
  size,
  maxHeight,
  tallHeight,
  fill,
  progress,
  viewportWidth,
  onMeasured,
  onEscape,
  children,
}: SheetPageLayerProps) {
  const animatedStyle = useAnimatedStyle(() => {
    if (role === "front") {
      if (motion === "fade") {
        return { opacity: progress.value, transform: [{ translateX: 0 }] };
      }
      return {
        opacity: 1,
        transform: [{ translateX: (1 - progress.value) * viewportWidth.value }],
      };
    }
    if (role === "back") {
      if (motion === "fade") {
        return { opacity: 1 - progress.value, transform: [{ translateX: 0 }] };
      }
      return {
        opacity: 1 - BACK_PAGE_DIM * progress.value,
        transform: [
          {
            translateX:
              -BACK_PAGE_OFFSET_RATIO * viewportWidth.value * progress.value,
          },
        ],
      };
    }
    if (role === "top") return { opacity: 1, transform: [{ translateX: 0 }] };
    return { opacity: 0, transform: [{ translateX: 0 }] };
  });

  const isTop = role === "top";
  const isMoving = role === "front" || role === "back";
  const reportsHeight = isTop || role === "measure";

  const handleLayout = (event: LayoutChangeEvent) => {
    if (!reportsHeight) return;
    onMeasured(instanceId, event.nativeEvent.layout.height);
  };

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents={isTop ? "auto" : "none"}
      importantForAccessibility={isTop ? "auto" : "no-hide-descendants"}
      accessibilityElementsHidden={!isTop}
      onAccessibilityEscape={isTop ? onEscape : undefined}
      style={[
        isTop
          ? styles.inFlowLayer
          : isMoving
            ? styles.movingLayer
            : styles.absoluteLayer,
        fill
          ? styles.fillLayer
          : size === "tall"
            ? { height: tallHeight }
            : size === "fit"
              ? { maxHeight }
              : { height: maxHeight },
        animatedStyle,
      ]}
    >
      <SheetSurfaceFill />
      {children}
    </Animated.View>
  );
}

function resolveLayerRoles(
  phase: StackPhase,
  pages: SheetPageEntry[],
): Map<number, LayerRole> {
  const roles = new Map<number, LayerRole>();
  for (const page of pages) roles.set(page.instanceId, "hidden");
  const topPage = pages[pages.length - 1];

  if (phase.name === "measuring") {
    roles.set(phase.transition.outgoingId, "top");
    roles.set(phase.transition.incomingId, "measure");
    return roles;
  }

  if (phase.name === "animating") {
    const { transition } = phase;
    const incomingIsFront = transition.kind !== "pop";
    roles.set(transition.incomingId, incomingIsFront ? "front" : "back");
    roles.set(transition.outgoingId, incomingIsFront ? "back" : "front");
    return roles;
  }

  if (phase.name === "gesture") {
    const backPage = pages[pages.length - 2];
    if (topPage) roles.set(topPage.instanceId, "front");
    if (backPage) roles.set(backPage.instanceId, "back");
    return roles;
  }

  if (topPage) roles.set(topPage.instanceId, "top");
  return roles;
}

interface SheetPageStackProps {
  pages: SheetPageEntry[];
  transition: SheetTransition | null;
  closing: boolean;
  fill?: boolean;
  onTransitionEnd: (transitionId: number) => void;
  onGestureBack: () => void;
  onEscape: () => void;
  renderPage: (
    entry: SheetPageEntry,
    depth: number,
    titleRef: RefObject<Text | null>,
  ) => ReactNode;
}

export const SheetPageStack = observer(function SheetPageStack({
  pages,
  transition,
  closing,
  fill = false,
  onTransitionEnd,
  onGestureBack,
  onEscape,
  renderPage,
}: SheetPageStackProps) {
  const app = useAppStore();
  const systemReducedMotion = useReducedMotion();
  const reducedMotion =
    Boolean(app.settings?.reducedMotion) || systemReducedMotion;
  const keyboardRoom = useSheetKeyboardRoom();
  const maxHeight = Math.min(useSheetMaxHeight(0.9), keyboardRoom);
  const tallHeight = Math.min(
    useSheetMaxHeight(TALL_SHEET_RATIO),
    keyboardRoom,
  );
  const progress = useSharedValue(1);
  const viewportWidth = useSharedValue(0);
  const edgePanAllowed = useSharedValue(false);
  const edgePanTracking = useSharedValue(false);
  const viewportHeightRef = useRef(0);
  const heightsRef = useRef(new Map<number, number>());
  const depthsRef = useRef(new Map<number, number>());
  const titleRefsRef = useRef(new Map<number, RefObject<Text | null>>());
  const [phase, setPhaseState] = useState<StackPhase>(IDLE_PHASE);
  const phaseRef = useRef<StackPhase>(IDLE_PHASE);
  const handledTransitionIdRef = useRef<number | null>(transition?.id ?? null);
  const pagesRef = useLatestRef(pages);
  const callbacksRef = useLatestRef({ onTransitionEnd, onGestureBack });

  const setPhase = useCallback((nextPhase: StackPhase) => {
    phaseRef.current = nextPhase;
    setPhaseState(nextPhase);
  }, []);

  const pendingTransition =
    transition && transition.id !== handledTransitionIdRef.current
      ? transition
      : null;

  const renderPhase: StackPhase = pendingTransition
    ? { name: "measuring", transition: pendingTransition }
    : !transition && (phase.name === "measuring" || phase.name === "animating")
      ? IDLE_PHASE
      : phase;

  const visibleHeight = useCallback((instanceId: number) => {
    return heightsRef.current.get(instanceId) ?? viewportHeightRef.current;
  }, []);

  const startAnimating = useCallback(
    (activeTransition: SheetTransition) => {
      const outgoingHeight = visibleHeight(activeTransition.outgoingId);
      const incomingHeight =
        heightsRef.current.get(activeTransition.incomingId) ?? outgoingHeight;
      setPhase({
        name: "animating",
        transition: activeTransition,
        frozenHeight: incomingHeight,
      });
    },
    [setPhase, visibleHeight],
  );

  const focusPageTitle = useCallback(
    (instanceId: number) => {
      requestAnimationFrame(() => {
        const titleNode = titleRefsRef.current.get(instanceId)?.current;
        if (titleNode)
          AccessibilityInfo.sendAccessibilityEvent(titleNode, "focus");
        const title = pagesRef.current.find(
          (page) => page.instanceId === instanceId,
        )?.options.title;
        if (Platform.OS === "android" && title) {
          AccessibilityInfo.announceForAccessibility(title);
        }
      });
    },
    [pagesRef],
  );

  const finishTransition = useCallback(
    (transitionId: number) => {
      const current = phaseRef.current;
      if (current.name !== "animating") return;
      if (current.transition.id !== transitionId) return;
      setPhase(IDLE_PHASE);
      callbacksRef.current.onTransitionEnd(transitionId);
      if (current.transition.kind !== "fade") {
        focusPageTitle(current.transition.incomingId);
      }
    },
    [focusPageTitle, setPhase, callbacksRef],
  );

  useEffect(() => {
    const initialTransitionId = handledTransitionIdRef.current;
    if (initialTransitionId !== null) {
      callbacksRef.current.onTransitionEnd(initialTransitionId);
    }
  }, [callbacksRef]);

  useLayoutEffect(() => {
    if (!transition) {
      const current = phaseRef.current;
      if (current.name === "measuring" || current.name === "animating") {
        cancelAnimation(progress);
        setPhase(IDLE_PHASE);
      }
      return;
    }
    if (transition.id === handledTransitionIdRef.current) return;
    handledTransitionIdRef.current = transition.id;
    edgePanAllowed.value = false;
    edgePanTracking.value = false;
    cancelAnimation(progress);
    progress.value = transition.kind === "pop" ? 1 : 0;
    if (heightsRef.current.has(transition.incomingId)) {
      startAnimating(transition);
      return;
    }
    setPhase({ name: "measuring", transition });
  }, [
    edgePanAllowed,
    edgePanTracking,
    progress,
    setPhase,
    startAnimating,
    transition,
  ]);

  useLayoutEffect(() => {
    if (!closing) return;
    edgePanAllowed.value = false;
    edgePanTracking.value = false;
    const current = phaseRef.current;
    if (current.name === "idle") return;
    cancelAnimation(progress);
    setPhase(IDLE_PHASE);
  }, [closing, edgePanAllowed, edgePanTracking, progress, setPhase]);

  useEffect(() => {
    if (phase.name !== "measuring") return;
    const measuringTransition = phase.transition;
    const timer = setTimeout(() => {
      const current = phaseRef.current;
      if (current.name !== "measuring") return;
      if (current.transition.id !== measuringTransition.id) return;
      startAnimating(measuringTransition);
    }, MEASURE_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [phase, startAnimating]);

  useEffect(() => {
    if (phase.name !== "animating") return;
    const { transition: activeTransition } = phase;
    const motion =
      activeTransition.kind === "fade" || reducedMotion ? "fade" : "slide";
    const duration =
      motion === "fade"
        ? FADE_DURATION_MS
        : activeTransition.kind === "pop"
          ? POP_DURATION_MS
          : PUSH_DURATION_MS;
    const target = activeTransition.kind === "pop" ? 0 : 1;
    const transitionId = activeTransition.id;
    progress.value = withTiming(
      target,
      { duration, easing: SLIDE_EASING, reduceMotion: ReduceMotion.Never },
      () => {
        "worklet";
        scheduleOnRN(finishTransition, transitionId);
      },
    );
  }, [finishTransition, phase, progress, reducedMotion]);

  const handleMeasured = useCallback(
    (instanceId: number, height: number) => {
      heightsRef.current.set(instanceId, height);
      const current = phaseRef.current;
      if (current.name !== "measuring") return;
      if (current.transition.incomingId !== instanceId) return;
      startAnimating(current.transition);
    },
    [startAnimating],
  );

  const beginGesture = useCallback(() => {
    const currentPages = pagesRef.current;
    const topPage = currentPages[currentPages.length - 1];
    const backPage = currentPages[currentPages.length - 2];
    if (phaseRef.current.name !== "idle" || !topPage || !backPage) {
      edgePanTracking.value = false;
      return;
    }
    const topHeight = visibleHeight(topPage.instanceId);
    const backHeight = heightsRef.current.get(backPage.instanceId) ?? topHeight;
    setPhase({
      name: "gesture",
      frozenHeight: Math.max(topHeight, backHeight),
    });
  }, [edgePanTracking, setPhase, visibleHeight, pagesRef]);

  const endGesture = useCallback(
    (completed: boolean) => {
      if (phaseRef.current.name !== "gesture") return;
      const currentPages = pagesRef.current;
      const revealedPage = currentPages[currentPages.length - 2];
      setPhase(IDLE_PHASE);
      if (!completed) return;
      callbacksRef.current.onGestureBack();
      if (revealedPage) focusPageTitle(revealedPage.instanceId);
    },
    [focusPageTitle, setPhase],
  );

  const topPageOptions = pages[pages.length - 1]?.options;
  const topPageLocked =
    topPageOptions?.dismissible === false || topPageOptions?.unsaved === true;
  const edgePanEnabled =
    Platform.OS === "ios" &&
    !reducedMotion &&
    !closing &&
    !topPageLocked &&
    pages.length > 1;
  const edgePanIdle = edgePanEnabled && renderPhase.name === "idle";

  useEffect(() => {
    edgePanAllowed.value = edgePanIdle;
  }, [edgePanAllowed, edgePanIdle]);

  const edgePan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(edgePanEnabled)
        .hitSlop({ left: 0, width: EDGE_PAN_WIDTH })
        .activeOffsetX(EDGE_PAN_ACTIVE_OFFSET_X)
        .failOffsetY([-EDGE_PAN_FAIL_OFFSET_Y, EDGE_PAN_FAIL_OFFSET_Y])
        .onStart(() => {
          if (!edgePanAllowed.value) return;
          edgePanTracking.value = true;
          progress.value = 1;
          scheduleOnRN(beginGesture);
        })
        .onUpdate((event) => {
          if (!edgePanTracking.value) return;
          const width = viewportWidth.value;
          if (width <= 0) return;
          progress.value = Math.min(
            1,
            Math.max(0, 1 - event.translationX / width),
          );
        })
        .onEnd((event) => {
          if (!edgePanTracking.value) return;
          edgePanTracking.value = false;
          const width = viewportWidth.value;
          const completed =
            event.translationX > width * EDGE_PAN_COMPLETE_RATIO ||
            event.velocityX > EDGE_PAN_COMPLETE_VELOCITY;
          progress.value = withTiming(
            completed ? 0 : 1,
            {
              duration: POP_DURATION_MS,
              easing: SLIDE_EASING,
              reduceMotion: ReduceMotion.Never,
            },
            (finished) => {
              "worklet";
              if (finished) scheduleOnRN(endGesture, completed);
            },
          );
        }),
    [
      beginGesture,
      edgePanAllowed,
      edgePanEnabled,
      edgePanTracking,
      endGesture,
      progress,
      viewportWidth,
    ],
  );

  const activeTransition =
    renderPhase.name === "measuring" || renderPhase.name === "animating"
      ? renderPhase.transition
      : null;

  const renderedEntries = useMemo(() => {
    const outgoingEntry = activeTransition?.outgoing;
    if (!outgoingEntry) return pages;
    if (pages.some((page) => page.instanceId === outgoingEntry.instanceId)) {
      return pages;
    }
    return activeTransition.kind === "pop"
      ? [...pages, outgoingEntry]
      : [outgoingEntry, ...pages];
  }, [activeTransition, pages]);

  pages.forEach((page, index) => {
    depthsRef.current.set(page.instanceId, index + 1);
  });

  useEffect(() => {
    const renderedIds = new Set(
      renderedEntries.map((entry) => entry.instanceId),
    );
    for (const instanceMap of [
      heightsRef.current,
      depthsRef.current,
      titleRefsRef.current,
    ]) {
      for (const instanceId of instanceMap.keys()) {
        if (!renderedIds.has(instanceId)) instanceMap.delete(instanceId);
      }
    }
  }, [renderedEntries]);

  const titleRefFor = (instanceId: number) => {
    const existing = titleRefsRef.current.get(instanceId);
    if (existing) return existing;
    const created = createRef<Text>();
    titleRefsRef.current.set(instanceId, created);
    return created;
  };

  const roles = resolveLayerRoles(renderPhase, renderedEntries);
  const motion: LayerMotion =
    renderPhase.name === "gesture"
      ? "slide"
      : activeTransition?.kind === "fade" || reducedMotion
        ? "fade"
        : "slide";
  const frozenHeight =
    renderPhase.name === "animating" || renderPhase.name === "gesture"
      ? renderPhase.frozenHeight
      : null;

  const handleViewportLayout = (event: LayoutChangeEvent) => {
    viewportWidth.value = event.nativeEvent.layout.width;
    viewportHeightRef.current = event.nativeEvent.layout.height;
  };

  const viewport = (
    <View
      collapsable={false}
      onLayout={handleViewportLayout}
      style={[
        styles.viewport,
        fill
          ? styles.fill
          : frozenHeight !== null
            ? { height: frozenHeight }
            : null,
      ]}
    >
      {renderedEntries.map((entry) => (
        <SheetPageLayer
          key={entry.instanceId}
          instanceId={entry.instanceId}
          role={roles.get(entry.instanceId) ?? "hidden"}
          motion={motion}
          size={entry.options.size ?? "fit"}
          maxHeight={maxHeight}
          tallHeight={tallHeight}
          fill={fill}
          progress={progress}
          viewportWidth={viewportWidth}
          onMeasured={handleMeasured}
          onEscape={onEscape}
        >
          {renderPage(
            entry,
            depthsRef.current.get(entry.instanceId) ?? 1,
            titleRefFor(entry.instanceId),
          )}
        </SheetPageLayer>
      ))}
    </View>
  );

  if (Platform.OS !== "ios") return viewport;

  return <GestureDetector gesture={edgePan}>{viewport}</GestureDetector>;
});

const styles = StyleSheet.create({
  viewport: {
    width: "100%",
    overflow: "hidden",
  },
  fill: {
    flex: 1,
  },
  fillLayer: {
    height: "100%",
  },
  inFlowLayer: {
    width: "100%",
  },
  absoluteLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  movingLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
