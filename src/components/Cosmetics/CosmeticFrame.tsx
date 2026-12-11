import {
  type APICosmeticSpec,
  CDNRoutes,
  COSMETIC_FRAME_UNIT,
  type CosmeticLayer,
} from "@mutualzz/types";
import {
  Canvas,
  createPicture,
  Picture,
  type SkCanvas,
  useAnimatedImageValue,
} from "@shopify/react-native-skia";
import { REST } from "@stores/REST.store";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useState } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { useDerivedValue, useSharedValue } from "react-native-reanimated";
import { CosmeticCanvas } from "./CosmeticCanvas";
import {
  drawFrameGlow,
  drawFrameLayers,
  drawNineSlice,
  type FrameCard,
  frameCardRadius,
  frameImageBorder,
  frameImageOutset,
  frameReach,
  frameShimmerBand,
  layerAnimates,
  layerSegments,
} from "./cosmeticDraw";
import { useCosmeticAnimate } from "./CosmeticMotion";
import { plainCosmeticSpec } from "./useEquippedCosmeticSpec";

const FrameImage = ({
  assetId,
  card,
  unit,
  width,
  height,
  animate,
}: {
  assetId: string;
  card: FrameCard;
  unit: number;
  width: number;
  height: number;
  animate: boolean;
}) => {
  const paused = useSharedValue(!animate);
  const image = useAnimatedImageValue(
    REST.makeCDNUrl(CDNRoutes.cosmeticAsset(assetId, animate)),
    paused,
  );

  useEffect(() => {
    paused.value = !animate;
  }, [animate, paused]);

  const picture = useDerivedValue(() => {
    const current = image.value;
    return createPicture(
      (canvas) => {
        if (!current) return;
        const outset = frameImageOutset(unit);
        drawNineSlice(
          canvas,
          current,
          {
            x: card.x - outset,
            y: card.y - outset,
            width: card.width + outset * 2,
            height: card.height + outset * 2,
          },
          frameImageBorder(unit),
        );
      },
      { width, height },
    );
  }, [card, unit, width, height]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={{ width, height }}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
};

const FrameSegment = ({
  layers,
  card,
  unit,
  shimmerBand,
  width,
  height,
  animate,
}: {
  layers: CosmeticLayer[];
  card: FrameCard;
  unit: number;
  shimmerBand: number;
  width: number;
  height: number;
  animate: boolean;
}) => {
  const draw = (canvas: SkCanvas, timeMs: number) => {
    "worklet";
    drawFrameLayers(canvas, layers, card, unit, shimmerBand, timeMs, animate);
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

const FrameGlow = ({
  layers,
  card,
  unit,
  width,
  height,
  animate,
}: {
  layers: CosmeticLayer[];
  card: FrameCard;
  unit: number;
  width: number;
  height: number;
  animate: boolean;
}) => {
  const draw = (canvas: SkCanvas, timeMs: number) => {
    "worklet";
    drawFrameGlow(canvas, layers, card, unit, timeMs, animate);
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

interface CosmeticProfileFrameProps {
  spec: APICosmeticSpec | null | undefined;
  unit?: number;
  style?: StyleProp<ViewStyle>;
  cardStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export const scaledFrameCardRadius = (
  spec: APICosmeticSpec | null | undefined,
  unit = COSMETIC_FRAME_UNIT,
) => frameCardRadius(spec) * (unit / COSMETIC_FRAME_UNIT);

export const CosmeticProfileFrame = observer(
  ({
    spec: sourceSpec,
    unit = COSMETIC_FRAME_UNIT,
    style,
    cardStyle,
    children,
  }: CosmeticProfileFrameProps) => {
    const animate = useCosmeticAnimate();
    const spec = plainCosmeticSpec(sourceSpec);
    const [cardSize, setCardSize] = useState<{
      width: number;
      height: number;
    } | null>(null);

    if (!spec?.layers.length) return children;

    const reach = frameReach(spec, unit);
    const card: FrameCard | null = cardSize
      ? {
          x: reach,
          y: reach,
          width: cardSize.width,
          height: cardSize.height,
          radius: scaledFrameCardRadius(spec, unit),
        }
      : null;
    const width = (cardSize?.width ?? 0) + reach * 2;
    const height = (cardSize?.height ?? 0) + reach * 2;
    const glowLayers = spec.layers.filter((layer) => layer.type === "glow");
    const frontLayers = spec.layers.filter((layer) => layer.type !== "glow");
    const shimmerBand = frameShimmerBand(spec, unit);

    return (
      <View style={[{ padding: reach }, style]}>
        {card && glowLayers.length > 0 && (
          <FrameGlow
            layers={glowLayers}
            card={card}
            unit={unit}
            width={width}
            height={height}
            animate={animate}
          />
        )}
        <View
          style={cardStyle}
          onLayout={(event) =>
            setCardSize({
              width: event.nativeEvent.layout.width,
              height: event.nativeEvent.layout.height,
            })
          }
        >
          {children}
        </View>
        {card &&
          layerSegments(frontLayers).map((segment) =>
            segment.type === "canvas" ? (
              <FrameSegment
                key={`canvas-${segment.start}`}
                layers={segment.layers}
                card={card}
                unit={unit}
                shimmerBand={shimmerBand}
                width={width}
                height={height}
                animate={animate}
              />
            ) : (
              <FrameImage
                key={`image-${segment.index}`}
                assetId={segment.assetId}
                card={card}
                unit={unit}
                width={width}
                height={height}
                animate={animate}
              />
            ),
          )}
      </View>
    );
  },
);
