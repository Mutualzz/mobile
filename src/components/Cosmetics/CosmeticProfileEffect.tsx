import type {
  APICosmeticSpec,
  CosmeticLayer,
  Snowflake,
} from "@mutualzz/types";
import { CDNRoutes } from "@mutualzz/types";
import type { SkCanvas } from "@shopify/react-native-skia";
import { REST } from "@stores/REST.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CosmeticCanvas } from "./CosmeticCanvas";
import { drawBoxLayers, layerAnimates, layerSegments } from "./cosmeticDraw";
import { useCosmeticAnimate } from "./CosmeticMotion";
import { useEquippedCosmeticSpec } from "./useEquippedCosmeticSpec";

const EffectSegment = ({
  layers,
  width,
  height,
  animate,
}: {
  layers: CosmeticLayer[];
  width: number;
  height: number;
  animate: boolean;
}) => {
  const draw = (canvas: SkCanvas, timeMs: number) => {
    "worklet";
    drawBoxLayers(
      canvas,
      layers,
      "profileEffect",
      width,
      height,
      0,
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

const EffectImage = ({
  assetId,
  animate,
}: {
  assetId: string;
  animate: boolean;
}) => {
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  return (
    <Image
      source={{
        uri: REST.makeCDNUrl(CDNRoutes.cosmeticAsset(assetId, animate)),
      }}
      autoplay={animate}
      onLoad={(event) =>
        setAspectRatio(event.source.width / Math.max(1, event.source.height))
      }
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        aspectRatio: aspectRatio ?? 1,
        opacity: aspectRatio ? 1 : 0,
      }}
    />
  );
};

interface CosmeticProfileEffectProps {
  userId?: Snowflake | null;
  member?: SpaceMember | null;
  specOverride?: APICosmeticSpec | null;
  radius?: number;
  zIndex?: number;
  onProfilePage?: boolean;
}

export const CosmeticProfileEffect = observer(
  ({
    userId,
    member,
    specOverride,
    radius = 0,
    zIndex = 5,
    onProfilePage = false,
  }: CosmeticProfileEffectProps) => {
    const animate = useCosmeticAnimate();
    const [size, setSize] = useState<{ width: number; height: number } | null>(
      null,
    );
    const spec = useEquippedCosmeticSpec(
      "profileEffect",
      userId,
      member,
      specOverride,
    );

    if (!spec?.layers.length) return null;
    if (onProfilePage && !spec.showOnProfilePage) return null;

    return (
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        onLayout={(event) =>
          setSize({
            width: event.nativeEvent.layout.width,
            height: event.nativeEvent.layout.height,
          })
        }
        style={[
          StyleSheet.absoluteFill,
          { overflow: "hidden", borderRadius: radius, zIndex },
        ]}
      >
        {size &&
          layerSegments(spec.layers).map((segment) =>
            segment.type === "canvas" ? (
              <EffectSegment
                key={`canvas-${segment.start}`}
                layers={segment.layers}
                width={size.width}
                height={size.height}
                animate={animate}
              />
            ) : (
              <EffectImage
                key={`image-${segment.index}`}
                assetId={segment.assetId}
                animate={animate}
              />
            ),
          )}
      </View>
    );
  },
);
