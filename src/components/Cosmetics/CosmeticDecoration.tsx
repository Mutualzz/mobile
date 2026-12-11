import {
  type APICosmeticSpec,
  CDNRoutes,
  COSMETIC_DECORATION_AVATAR_AREA,
  type CosmeticLayer,
} from "@mutualzz/types";
import type { SkCanvas } from "@shopify/react-native-skia";
import { REST } from "@stores/REST.store";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { View } from "react-native";
import { CosmeticCanvas } from "./CosmeticCanvas";
import {
  decorationGlowPadding,
  decorationPadding,
  drawDecorationGlow,
  drawDecorationLayers,
  layerAnimates,
  layerSegments,
  showsImageArt,
} from "./cosmeticDraw";
import { useCosmeticAnimate } from "./CosmeticMotion";
import { plainCosmeticSpec } from "./useEquippedCosmeticSpec";

export interface AvatarCosmeticOverrides {
  decoration?: APICosmeticSpec | null;
  profileEffect?: APICosmeticSpec | null;
  profileFrame?: APICosmeticSpec | null;
}

const DecorationImage = ({
  assetId,
  size,
  padding,
  animate,
}: {
  assetId: string;
  size: number;
  padding: number;
  animate: boolean;
}) => {
  const [naturalWidth, setNaturalWidth] = useState<number | null>(null);
  const scale = naturalWidth
    ? naturalWidth / COSMETIC_DECORATION_AVATAR_AREA
    : 1;

  if (scale > 1 && !showsImageArt(size)) return null;

  const drawnSize = size * scale;
  const offset = padding - (drawnSize - size) / 2;

  return (
    <Image
      source={{
        uri: REST.makeCDNUrl(CDNRoutes.cosmeticAsset(assetId, animate)),
      }}
      onLoad={(event) => setNaturalWidth(event.source.width)}
      autoplay={animate}
      style={{
        position: "absolute",
        top: offset,
        left: offset,
        width: drawnSize,
        height: drawnSize,
        opacity: naturalWidth ? 1 : 0,
      }}
    />
  );
};

const DecorationSegment = ({
  layers,
  size,
  padding,
  animate,
}: {
  layers: CosmeticLayer[];
  size: number;
  padding: number;
  animate: boolean;
}) => {
  const canvasSize = size + padding * 2;
  const segmentAnimates = animate && layers.some(layerAnimates);
  const draw = (canvas: SkCanvas, timeMs: number) => {
    "worklet";
    drawDecorationLayers(canvas, layers, size, padding, timeMs, animate);
  };

  return (
    <CosmeticCanvas
      width={canvasSize}
      height={canvasSize}
      animate={segmentAnimates}
      draw={draw}
      style={{ position: "absolute", top: 0, left: 0 }}
    />
  );
};

const DecorationGlow = ({
  layers,
  size,
  animate,
  padding,
}: {
  layers: CosmeticLayer[];
  size: number;
  animate: boolean;
  padding: number;
}) => {
  const canvasSize = size + padding * 2;
  const glowAnimates = animate && layers.some(layerAnimates);
  const draw = (canvas: SkCanvas, timeMs: number) => {
    "worklet";
    drawDecorationGlow(canvas, layers, size, padding, timeMs, animate);
  };

  return (
    <CosmeticCanvas
      width={canvasSize}
      height={canvasSize}
      animate={glowAnimates}
      draw={draw}
      style={{ position: "absolute", top: -padding, left: -padding }}
    />
  );
};

export const CosmeticDecoration = observer(
  ({
    spec: sourceSpec,
    size,
    children,
  }: {
    spec: APICosmeticSpec | null;
    size: number;
    children: ReactNode;
  }) => {
    const animate = useCosmeticAnimate();
    const spec = plainCosmeticSpec(sourceSpec);

    if (!spec?.layers.length) return children;

    const glowLayers = spec.layers.filter((layer) => layer.type === "glow");
    const aboveLayers = spec.layers.filter((layer) => layer.type !== "glow");
    const padding = decorationPadding(spec, size);
    const canvasSize = size + padding * 2;

    return (
      <View style={{ width: size, height: size }}>
        {glowLayers.length > 0 && (
          <DecorationGlow
            layers={glowLayers}
            size={size}
            animate={animate}
            padding={decorationGlowPadding(spec, size)}
          />
        )}
        {children}
        {aboveLayers.length > 0 && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -padding,
              left: -padding,
              width: canvasSize,
              height: canvasSize,
            }}
          >
            {layerSegments(aboveLayers).map((segment) =>
              segment.type === "canvas" ? (
                <DecorationSegment
                  key={`canvas-${segment.start}`}
                  layers={segment.layers}
                  size={size}
                  padding={padding}
                  animate={animate}
                />
              ) : (
                <DecorationImage
                  key={`image-${segment.index}`}
                  assetId={segment.assetId}
                  size={size}
                  padding={padding}
                  animate={animate}
                />
              ),
            )}
          </View>
        )}
      </View>
    );
  },
);
