import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useNativeFont } from "@hooks/useNativeFont";
import type { APIDisplayNameStyle } from "@mutualzz/types";
import {
  type ColorLike,
  extractGradientInfo,
  formatColor,
  isValidGradient,
  normalizeGradientStopPositions,
  normalizeTypography,
} from "@mutualzz/ui-core";
import {
  angleToSkia,
  Typography,
  type TypographyProps,
  useTheme,
} from "@mutualzz/ui-native";
import MaskedView from "@react-native-masked-view/masked-view";
import { Canvas, LinearGradient, Rect, vec } from "@shopify/react-native-skia";
import { observer } from "mobx-react-lite";
import { useEffect, useState, type ReactNode } from "react";
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const RAINBOW_COLORS = [
  "#ff4d4d",
  "#ffb84d",
  "#fff34d",
  "#4dff88",
  "#4dc3ff",
  "#b84dff",
  "#ff4d4d",
];
const WHITE_SHINE = "rgba(255, 255, 255, 0.85)";
const SHINE_POSITIONS = [0.4, 0.5, 0.6];
const RAINBOW_DURATION_MS = 4000;
const SHIMMER_DURATION_MS = 2800;
const NAME_CLIP_ROOM_EM = 0.35;

export const nameClipStyles = (fontSize: number) => {
  const room = Math.round(fontSize * NAME_CLIP_ROOM_EM);
  return {
    text: { paddingVertical: room },
    container: { marginVertical: -room },
  };
};

interface NameStyleSource {
  displayNameStyle?: APIDisplayNameStyle | null;
}

export const withRoleNameStyle = (
  roleStyle: APIDisplayNameStyle | null | undefined,
  userStyle: APIDisplayNameStyle | null | undefined,
  overrideMemberStyle = false,
): APIDisplayNameStyle | null => {
  if (!roleStyle) return userStyle ?? null;
  if (!userStyle) return roleStyle;

  if (overrideMemberStyle)
    return { ...roleStyle, font: userStyle.font ?? roleStyle.font };

  return {
    color: userStyle.color ?? roleStyle.color,
    font: userStyle.font ?? roleStyle.font,
    effect: userStyle.effect ?? roleStyle.effect,
    effectColor: userStyle.effect
      ? userStyle.effectColor
      : roleStyle.effectColor,
  };
};

export const resolveNameStyle = (
  member: NameStyleSource | null | undefined,
  user: NameStyleSource | null | undefined,
) => member?.displayNameStyle ?? user?.displayNameStyle ?? null;

interface GradientFill {
  colors: string[];
  positions: number[];
  angle: number;
}

export type NameFill =
  | { kind: "gradient"; gradient: GradientFill }
  | { kind: "rainbow" }
  | { kind: "shimmer"; base: GradientFill | string; shine?: string };

const isSameColor = (first: string, second: string) =>
  formatColor(first as ColorLike, { format: "hex" }).toLowerCase() ===
  formatColor(second as ColorLike, { format: "hex" }).toLowerCase();

export const shimmerFill = (
  base: GradientFill | string,
  effectColor: string,
): NameFill => ({
  kind: "shimmer",
  base,
  shine:
    typeof base === "string" && !isSameColor(base, effectColor)
      ? effectColor
      : undefined,
});

const withAlpha = (color: string, alpha: number) =>
  formatColor(color as ColorLike, { format: "hexa", alpha });

const toGradientFill = (color: string): GradientFill | null => {
  const info = extractGradientInfo(color as ColorLike);
  if (!info) return null;
  return {
    colors: info.colors.map((stop) => String(stop)),
    positions: normalizeGradientStopPositions(
      info.colors.length,
      info.positions,
    ).map((position) => position / 100),
    angle: info.angle,
  };
};

export const resolveShadowStyle = (
  effect: APIDisplayNameStyle["effect"],
  effectColor: string,
): TextStyle | null => {
  switch (effect) {
    case "glow":
      return {
        textShadowColor: effectColor,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 6,
      };
    case "neon":
      return {
        textShadowColor: effectColor,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 10,
      };
    case "shadow":
      return {
        textShadowColor: withAlpha(effectColor, 70),
        textShadowOffset: { width: 2, height: 2 },
        textShadowRadius: 1,
      };
    case "outline":
      return {
        textShadowColor: effectColor,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 1.5,
      };
    default:
      return null;
  }
};

export const NameFillCanvas = ({
  fill,
  reducedMotion,
}: {
  fill: NameFill;
  reducedMotion: boolean;
}) => {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const progress = useSharedValue(0);
  const animated =
    !reducedMotion && (fill.kind === "rainbow" || fill.kind === "shimmer");
  const { width, height } = size;

  useEffect(() => {
    cancelAnimation(progress);
    progress.value = 0;
    if (!animated) return;
    progress.value = withRepeat(
      withTiming(1, {
        duration:
          fill.kind === "rainbow" ? RAINBOW_DURATION_MS : SHIMMER_DURATION_MS,
        easing: Easing.linear,
      }),
      -1,
      false,
    );
    return () => cancelAnimation(progress);
  }, [animated, fill.kind, progress]);

  const rainbowStart = useDerivedValue(() =>
    vec(progress.value * width * 2, 0),
  );
  const rainbowEnd = useDerivedValue(() =>
    vec(progress.value * width * 2 + width * 2, 0),
  );
  const shineStart = useDerivedValue(() =>
    vec(width * 0.5 - progress.value * width * 2, 0),
  );
  const shineEnd = useDerivedValue(() =>
    vec(width * 2.5 - progress.value * width * 2, 0),
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const { width: nextWidth, height: nextHeight } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === nextWidth && current.height === nextHeight
        ? current
        : { width: nextWidth, height: nextHeight },
    );
  };

  const renderGradient = (gradient: GradientFill) => {
    const points = angleToSkia(gradient.angle, width, height);
    return (
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient
          start={vec(points.start.x, points.start.y)}
          end={vec(points.end.x, points.end.y)}
          colors={gradient.colors}
          positions={gradient.positions}
        />
      </Rect>
    );
  };

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
      {width > 0 && height > 0 ? (
        <Canvas style={StyleSheet.absoluteFill}>
          {fill.kind === "rainbow" ? (
            <Rect x={0} y={0} width={width} height={height}>
              <LinearGradient
                start={rainbowStart}
                end={rainbowEnd}
                colors={RAINBOW_COLORS}
                mode="repeat"
              />
            </Rect>
          ) : fill.kind === "gradient" ? (
            renderGradient(fill.gradient)
          ) : typeof fill.base === "string" ? (
            <Rect x={0} y={0} width={width} height={height} color={fill.base} />
          ) : (
            renderGradient(fill.base)
          )}
          {fill.kind === "shimmer" && animated ? (
            <Rect x={0} y={0} width={width} height={height}>
              <LinearGradient
                start={shineStart}
                end={shineEnd}
                colors={[
                  "transparent",
                  fill.shine ?? WHITE_SHINE,
                  "transparent",
                ]}
                positions={SHINE_POSITIONS}
              />
            </Rect>
          ) : null}
        </Canvas>
      ) : null}
    </View>
  );
};

export const resolveNameAppearance = (
  nameStyle: APIDisplayNameStyle,
  primaryColor: string,
  textColor: string,
) => {
  const color = nameStyle.color ?? null;
  const gradient =
    color && isValidGradient(color) ? toGradientFill(color) : null;
  const solidColor = color && !gradient ? color : null;
  const effectColor = nameStyle.effectColor ?? solidColor ?? primaryColor;

  const fill: NameFill | null =
    nameStyle.effect === "rainbow"
      ? { kind: "rainbow" }
      : nameStyle.effect === "shimmer"
        ? shimmerFill(gradient ?? solidColor ?? textColor, effectColor)
        : gradient
          ? { kind: "gradient", gradient }
          : null;

  return {
    fill,
    solidColor,
    shadowStyle: resolveShadowStyle(nameStyle.effect, effectColor),
  };
};

interface Props extends Omit<TypographyProps, "children"> {
  userId?: string | null;
  nameStyle?: APIDisplayNameStyle | null;
  fallbackColor?: string | null;
  containerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export const UserDisplayName = observer(
  ({
    userId,
    nameStyle,
    fallbackColor,
    containerStyle,
    style,
    children,
    ...typographyProps
  }: Props) => {
    const { theme } = useTheme();
    const reducedMotion = usePrefersReducedMotion();
    const fontResolver = useNativeFont(nameStyle?.font, userId);

    const level = normalizeTypography(
      theme.typography.levels[typographyProps.level ?? "body-md"],
    );
    const clip =
      typographyProps.truncate === "single"
        ? nameClipStyles(level.fontSize)
        : null;

    if (!nameStyle)
      return (
        <Typography
          {...typographyProps}
          style={[style, clip?.text, clip?.container]}
        >
          {children}
        </Typography>
      );

    const levelWeight = level.fontWeight as TextStyle["fontWeight"];
    const fontStyle =
      fontResolver?.(
        StyleSheet.flatten(style)?.fontWeight ??
          typographyProps.weight ??
          levelWeight,
      ) ?? null;

    const { fill, solidColor, shadowStyle } = resolveNameAppearance(
      nameStyle,
      String(theme.colors.primary),
      fallbackColor ?? String(theme.typography.colors.primary),
    );

    const textStyle = [
      style,
      fontStyle,
      solidColor ? { color: solidColor } : null,
      shadowStyle,
      clip?.text,
    ];

    if (!fill)
      return (
        <Typography {...typographyProps} style={[textStyle, clip?.container]}>
          {children}
        </Typography>
      );

    return (
      <MaskedView
        style={[styles.masked, containerStyle, clip?.container]}
        maskElement={
          <Typography
            {...typographyProps}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[textStyle, styles.maskText]}
          >
            {children}
          </Typography>
        }
      >
        <Typography {...typographyProps} style={[textStyle, styles.hiddenText]}>
          {children}
        </Typography>
        <NameFillCanvas fill={fill} reducedMotion={reducedMotion} />
      </MaskedView>
    );
  },
);

const styles = StyleSheet.create({
  masked: {
    flexShrink: 1,
    minWidth: 0,
  },
  maskText: {
    color: "black",
  },
  hiddenText: {
    opacity: 0,
  },
});
