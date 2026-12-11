import { useAppStore } from "@hooks/useStores";
import {
  type APICosmeticSpec,
  CDNRoutes,
  type CosmeticLayer,
  type Snowflake,
} from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import { type SkCanvas, Skia } from "@shopify/react-native-skia";
import { resolveEquippedCosmeticId } from "@stores/Cosmetic.store";
import { REST } from "@stores/REST.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { CosmeticCanvas } from "./CosmeticCanvas";
import {
  drawBoxLayers,
  drawNameplateOverlay,
  layerAnimates,
  layerSegments,
} from "./cosmeticDraw";
import { useCosmeticMotionAllowed } from "./CosmeticMotion";
import { plainCosmeticSpec } from "./useEquippedCosmeticSpec";

const ACTIVE_TINT = 0.14;
const PRESSED_TINT = 0.08;
const TINT_FADE_MS = 120;
const CSS_EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

const cssColorWithOpacity = (color: string, opacity: number) => {
  const [red, green, blue, alpha] = Skia.Color(color);
  return `rgba(${Math.round(red * 255)}, ${Math.round(green * 255)}, ${Math.round(blue * 255)}, ${alpha * opacity})`;
};

const NameplateSegment = ({
  layers,
  width,
  height,
  radius,
  animate,
}: {
  layers: CosmeticLayer[];
  width: number;
  height: number;
  radius: number;
  animate: boolean;
}) => {
  const draw = (canvas: SkCanvas, timeMs: number) => {
    "worklet";
    drawBoxLayers(
      canvas,
      layers,
      "nameplate",
      width,
      height,
      radius,
      timeMs,
      animate,
    );
  };

  return (
    <CosmeticCanvas
      width={width}
      height={height}
      animate={animate && layers.some(layerAnimates)}
      draw={draw}
      style={StyleSheet.absoluteFill}
    />
  );
};

interface CosmeticNameplateProps {
  userId?: Snowflake | null;
  member?: SpaceMember | null;
  pressed: boolean;
  active?: boolean;
  radius: number;
  specOverride?: APICosmeticSpec | null;
}

export const useNameplateSpec = (
  userId: Snowflake | null | undefined,
  member?: SpaceMember | null,
  specOverride?: APICosmeticSpec | null,
) => {
  const app = useAppStore();
  if (specOverride !== undefined) return plainCosmeticSpec(specOverride);
  if (!userId) return null;
  const cosmeticId = resolveEquippedCosmeticId(
    "nameplate",
    app.users.get(userId)?.equippedCosmetics,
    member?.equippedCosmetics,
  );
  return cosmeticId
    ? (plainCosmeticSpec(app.cosmetics.get(cosmeticId)?.spec) ?? null)
    : null;
};

export const CosmeticNameplate = observer(
  ({
    userId,
    member,
    pressed,
    active,
    radius,
    specOverride,
  }: CosmeticNameplateProps) => {
    const { theme } = useTheme();
    const motionAllowed = useCosmeticMotionAllowed();
    const [size, setSize] = useState<{ width: number; height: number } | null>(
      null,
    );
    const spec = useNameplateSpec(userId, member, specOverride);
    const tintVisible = Boolean(active || pressed);
    const tintFade = useSharedValue(tintVisible ? 1 : 0);

    useEffect(() => {
      tintFade.value = withTiming(tintVisible ? 1 : 0, {
        duration: TINT_FADE_MS,
        easing: CSS_EASE,
      });
    }, [tintVisible, tintFade]);

    const tintStyle = useAnimatedStyle(() => ({ opacity: tintFade.value }));

    if (!spec?.layers.length) return null;

    const animate = pressed && motionAllowed;
    const dark = theme.type === "dark";
    const tintColor = theme.typography.colors.primary;
    const tintBackground = cssColorWithOpacity(
      tintColor,
      active ? ACTIVE_TINT : PRESSED_TINT,
    );

    const drawOverlay = (canvas: SkCanvas) => {
      "worklet";
      if (!size) return;
      drawNameplateOverlay(canvas, size.width, size.height, radius, dark);
    };

    return (
      <View
        pointerEvents="none"
        onLayout={(event) =>
          setSize({
            width: event.nativeEvent.layout.width,
            height: event.nativeEvent.layout.height,
          })
        }
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius, overflow: "hidden" },
        ]}
      >
        {size &&
          layerSegments(spec.layers).map((segment) =>
            segment.type === "canvas" ? (
              <NameplateSegment
                key={`canvas-${segment.start}`}
                layers={segment.layers}
                width={size.width}
                height={size.height}
                radius={radius}
                animate={animate}
              />
            ) : (
              <Image
                key={`image-${segment.index}`}
                source={{
                  uri: REST.makeCDNUrl(
                    CDNRoutes.cosmeticAsset(segment.assetId, animate),
                  ),
                }}
                autoplay={animate}
                contentFit="cover"
                contentPosition="left center"
                style={StyleSheet.absoluteFill}
              />
            ),
          )}
        {size && (
          <CosmeticCanvas
            width={size.width}
            height={size.height}
            animate={false}
            draw={drawOverlay}
            style={StyleSheet.absoluteFill}
          />
        )}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: tintBackground },
            tintStyle,
          ]}
        />
      </View>
    );
  },
);
