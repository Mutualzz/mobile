import {
  NameFillCanvas,
  resolveShadowStyle,
  shimmerFill,
  type NameFill,
} from "@components/User/UserDisplayName";
import { useNativeFontState } from "@hooks/useNativeFont";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import type {
  APIMobileProfileBlock,
  ProfileBlockAppearance,
  ProfileBlockEntrance,
} from "@mutualzz/types";
import {
  getProfileBlockAppearanceStyle,
  PROFILE_BLOCK_BLUR_MAX,
  PROFILE_BLOCK_BORDER_WIDTH_MAX,
  PROFILE_BLOCK_PADDING_MAX,
  supportsProfileBlockFont,
  supportsProfileBlockPadding,
  supportsProfileBlockTextAlign,
} from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import MaskedView from "@react-native-masked-view/masked-view";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { requireOptionalNativeModule } from "expo";
import { BlurTargetView, BlurView } from "expo-blur";
import { StyleSheet, View, type TextStyle, type ViewStyle } from "react-native";
import {
  Easing,
  measure,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const ENTRANCE_DURATION_MS = 450;
const ENTRANCE_SLIDE_DISTANCE = 24;
const ENTRANCE_VIEWPORT_AMOUNT = 0.2;
const ENTRANCE_SETTLE_MS = 350;

export interface WidgetViewport {
  scrollRef: AnimatedRef<any>;
  scrollOffset: SharedValue<number>;
  blurTarget: RefObject<View | null>;
}

const GLASS_INTENSITY_PER_PIXEL = 5;
const GLASS_FALLBACK_COLOR = "rgba(255, 255, 255, 0.08)";

const hasNativeBlur = !!requireOptionalNativeModule("ExpoBlur");

export const WidgetBlurTarget = ({
  targetRef,
  children,
}: {
  targetRef: RefObject<View | null>;
  children: ReactNode;
}) =>
  hasNativeBlur ? (
    <BlurTargetView ref={targetRef} style={StyleSheet.absoluteFill}>
      {children}
    </BlurTargetView>
  ) : (
    <View ref={targetRef} style={StyleSheet.absoluteFill}>
      {children}
    </View>
  );

export const WidgetGlass = ({ blur }: { blur: number }) => {
  const viewport = useContext(WidgetViewportContext);
  if (!hasNativeBlur) {
    return (
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: GLASS_FALLBACK_COLOR },
        ]}
      />
    );
  }
  return (
    <BlurView
      pointerEvents="none"
      intensity={Math.min(100, blur * GLASS_INTENSITY_PER_PIXEL)}
      tint="default"
      blurTarget={viewport?.blurTarget}
      blurMethod={viewport ? "dimezisBlurViewSdk31Plus" : "none"}
      style={StyleSheet.absoluteFill}
    />
  );
};

export const WidgetViewportContext = createContext<WidgetViewport | null>(null);

export const useRevealInViewport = (enabled: boolean) => {
  const viewport = useContext(WidgetViewportContext);
  const itemRef = useAnimatedRef<any>();
  const layoutVersion = useSharedValue(0);
  const watching = enabled && !!viewport;
  const [revealed, setRevealed] = useState(!watching);
  const [settled, setSettled] = useState(!watching);

  useEffect(() => {
    if (!watching) setRevealed(true);
  }, [watching]);

  useEffect(() => {
    if (!watching) return;
    const timer = setTimeout(() => {
      setSettled(true);
      layoutVersion.value += 1;
    }, ENTRANCE_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [watching, layoutVersion]);

  const scrollRef = viewport?.scrollRef;
  const scrollOffset = viewport?.scrollOffset;

  useAnimatedReaction(
    () => (scrollOffset ? scrollOffset.value : 0) + layoutVersion.value,
    () => {
      if (!watching || !settled || revealed || !scrollRef) return;
      const item = measure(itemRef);
      const container = measure(scrollRef);
      if (!item || !container || item.height <= 0) return;
      const visibleTop = Math.max(item.pageY, container.pageY);
      const visibleBottom = Math.min(
        item.pageY + item.height,
        container.pageY + container.height,
      );
      if (
        visibleBottom - visibleTop >=
        item.height * ENTRANCE_VIEWPORT_AMOUNT
      ) {
        scheduleOnRN(setRevealed, true);
      }
    },
    [watching, settled, revealed],
  );

  return {
    itemRef,
    revealed,
    onLayout: () => {
      layoutVersion.value += 1;
    },
  };
};

const clampNumber = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const resolveWidgetPadding = (
  block: APIMobileProfileBlock,
  fallback: number,
) =>
  supportsProfileBlockPadding(block.type) && block.appearance?.padding != null
    ? clampNumber(
        Math.round(block.appearance.padding),
        0,
        PROFILE_BLOCK_PADDING_MAX,
      )
    : fallback;

export const getWidgetChromeStyle = (
  appearance: ProfileBlockAppearance | null | undefined,
  fallbackBorderColor: string,
) => {
  const resolved = getProfileBlockAppearanceStyle(appearance);
  const borderWidth = clampNumber(
    Math.round(appearance?.borderWidth ?? 0),
    0,
    PROFILE_BLOCK_BORDER_WIDTH_MAX,
  );

  const frame: ViewStyle = {};
  if (borderWidth > 0) {
    frame.borderWidth = borderWidth;
    frame.borderStyle = appearance?.borderStyle ?? "solid";
    frame.borderColor = appearance?.borderColor || fallbackBorderColor;
  }
  return {
    frame,
    opacity: resolved.opacity ?? 1,
    boxShadow: resolved.boxShadow,
    glassBlur: resolved.glass
      ? clampNumber(
          Math.round(appearance?.blur ?? 0),
          0,
          PROFILE_BLOCK_BLUR_MAX,
        )
      : 0,
  };
};

const ENTRANCE_OFFSETS: Record<
  ProfileBlockEntrance,
  { translateX: number; translateY: number; scale: number; rotateX: number }
> = {
  fade: { translateX: 0, translateY: 0, scale: 1, rotateX: 0 },
  blur: { translateX: 0, translateY: 0, scale: 1, rotateX: 0 },
  slide: {
    translateX: 0,
    translateY: ENTRANCE_SLIDE_DISTANCE,
    scale: 1,
    rotateX: 0,
  },
  slideDown: {
    translateX: 0,
    translateY: -ENTRANCE_SLIDE_DISTANCE,
    scale: 1,
    rotateX: 0,
  },
  slideLeft: {
    translateX: -ENTRANCE_SLIDE_DISTANCE,
    translateY: 0,
    scale: 1,
    rotateX: 0,
  },
  slideRight: {
    translateX: ENTRANCE_SLIDE_DISTANCE,
    translateY: 0,
    scale: 1,
    rotateX: 0,
  },
  zoom: { translateX: 0, translateY: 0, scale: 0.9, rotateX: 0 },
  flip: { translateX: 0, translateY: 0, scale: 1, rotateX: 60 },
};

export const useWidgetEntrance = (
  block: APIMobileProfileBlock,
  enabled: boolean,
): ProfileBlockEntrance | undefined => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const entrance = block.appearance?.entrance;
  return enabled && entrance && !prefersReducedMotion ? entrance : undefined;
};

const ENTRANCE_BLUR_RADIUS = 8;

export const useWidgetEntranceStyle = (entrance?: ProfileBlockEntrance) => {
  const progress = useSharedValue(entrance ? 0 : 1);
  const offset = entrance ? ENTRANCE_OFFSETS[entrance] : null;
  const blurs = entrance === "blur";

  useEffect(() => {
    if (!entrance) return;
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: ENTRANCE_DURATION_MS,
      easing: Easing.out(Easing.quad),
    });
  }, [entrance, progress]);

  return useAnimatedStyle(() => {
    if (!offset) return {};
    const remaining = 1 - progress.value;
    return {
      opacity: progress.value,
      transform: [
        { perspective: 800 },
        { translateX: offset.translateX * remaining },
        { translateY: offset.translateY * remaining },
        { scale: 1 + (offset.scale - 1) * remaining },
        { rotateX: `${offset.rotateX * remaining}deg` },
      ],
      ...(blurs
        ? { filter: [{ blur: ENTRANCE_BLUR_RADIUS * remaining }] }
        : {}),
    };
  });
};

export const useWidgetTextAppearance = (
  block: APIMobileProfileBlock,
  ownerId?: string | null,
) => {
  const { theme } = useTheme();
  const appearance = block.appearance;
  const { resolver: fontResolver, pending: fontPending } = useNativeFontState(
    supportsProfileBlockFont(block.type) ? appearance?.font : null,
    ownerId,
  );
  const fontStyle = fontResolver?.(400) ?? null;
  const supportsText = supportsProfileBlockTextAlign(block.type);
  const effect = supportsText ? appearance?.textEffect : undefined;
  const effectColor =
    appearance?.textEffectColor ?? String(theme.colors.primary);

  const textStyle: TextStyle = {
    ...(fontStyle ?? {}),
    ...(supportsText && appearance?.textAlign
      ? { textAlign: appearance.textAlign }
      : {}),
    ...(effect ? (resolveShadowStyle(effect, effectColor) ?? {}) : {}),
  };

  const fill: NameFill | null =
    effect === "rainbow"
      ? { kind: "rainbow" }
      : effect === "shimmer"
        ? shimmerFill(String(theme.typography.colors.primary), effectColor)
        : null;

  return { textStyle, fill, fontPending };
};

export const WidgetTextEffect = ({
  fill,
  children,
}: {
  fill: NameFill | null;
  children: ReactNode;
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  if (!fill) return <>{children}</>;

  return (
    <MaskedView
      style={styles.masked}
      maskElement={
        <View
          style={styles.mask}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {children}
        </View>
      }
    >
      <View style={styles.hidden}>{children}</View>
      <NameFillCanvas fill={fill} reducedMotion={prefersReducedMotion} />
    </MaskedView>
  );
};

const styles = StyleSheet.create({
  masked: {
    flex: 1,
    minHeight: 0,
  },
  mask: {
    flex: 1,
  },
  hidden: {
    flex: 1,
    opacity: 0,
  },
});
