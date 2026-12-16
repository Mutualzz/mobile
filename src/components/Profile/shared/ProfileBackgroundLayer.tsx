import MaskedView from "@react-native-masked-view/masked-view";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import type { ProfileBackgroundImageFit } from "@mutualzz/types";
import type { UserProfile } from "@stores/objects/UserProfile";
import {
  extractGradientInfo,
  normalizeGradientStopPositions,
  resolveProfileBackgroundFill,
  type ColorLike,
} from "@mutualzz/ui-core";
import { angleToSkia, useTheme } from "@mutualzz/ui-native";
import {
  Canvas,
  ImageShader,
  Rect,
  LinearGradient as SkiaLinearGradient,
  rect,
  useImage,
  vec,
} from "@shopify/react-native-skia";
import { Image as ExpoImage } from "expo-image";
import { useMemo, useState } from "react";
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";

interface Props {
  profile: UserProfile;
  backgroundColor?: string | null;
  backgroundImage?: string | null;
  backgroundImageFit?: ProfileBackgroundImageFit | null;
  firstScreenHeight?: number;
  style?: StyleProp<ViewStyle>;
}

const FIT_WIDTH_FADE_START = 80;

interface FitWidthImageProps {
  uri: string;
  width: number;
  minHeight: number;
}

function FitWidthBackgroundImage({
  uri,
  width,
  minHeight,
}: FitWidthImageProps) {
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const height = Math.max(aspectRatio ? width / aspectRatio : width, minHeight);

  return (
    <MaskedView
      style={{ position: "absolute", top: 0, left: 0, width, height }}
      maskElement={
        <View
          style={{
            flex: 1,
            experimental_backgroundImage: `linear-gradient(to bottom, black ${FIT_WIDTH_FADE_START}%, transparent)`,
          }}
        />
      }
    >
      <ExpoImage
        source={{ uri }}
        style={{ width, height }}
        contentFit="cover"
        contentPosition="top center"
        cachePolicy="memory-disk"
        recyclingKey={uri}
        onLoad={(event) => {
          const { width: imageWidth, height: imageHeight } = event.source;
          if (imageWidth > 0 && imageHeight > 0)
            setAspectRatio(imageWidth / imageHeight);
        }}
      />
    </MaskedView>
  );
}

interface RepeatedImageProps {
  uri: string;
  fit: "tile" | "repeatDown";
  width: number;
  height: number;
}

function RepeatedBackgroundImage({
  uri,
  fit,
  width,
  height,
}: RepeatedImageProps) {
  const image = useImage(uri);
  if (!image || width <= 0 || height <= 0) return null;

  const imageWidth = image.width();
  const imageHeight = image.height();
  const scaledHeight = (width * imageHeight) / imageWidth;

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Rect x={0} y={0} width={width} height={height}>
        <ImageShader
          image={image}
          tx={fit === "tile" ? "repeat" : "clamp"}
          ty="repeat"
          fit="fill"
          rect={
            fit === "tile"
              ? rect(0, 0, imageWidth, imageHeight)
              : rect(0, 0, width, scaledHeight)
          }
        />
      </Rect>
    </Canvas>
  );
}

export function ProfileBackgroundLayer({
  profile,
  backgroundColor,
  backgroundImage,
  backgroundImageFit,
  firstScreenHeight = 0,
  style,
}: Props) {
  const { theme } = useTheme();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });

  const resolvedBackgroundColor =
    backgroundColor !== undefined ? backgroundColor : profile.backgroundColor;
  const backgroundImageSource =
    backgroundImage !== undefined ? backgroundImage : profile.backgroundImage;
  const backgroundImageUrl = profile.constructBackgroundUrlFrom(
    backgroundImageSource,
    undefined,
    undefined,
    !prefersReducedMotion && !!backgroundImageSource?.startsWith("a_"),
  );
  const fit =
    backgroundImageFit !== undefined
      ? backgroundImageFit
      : profile.backgroundImageFit;

  const fill = useMemo(
    () =>
      resolveProfileBackgroundFill(
        resolvedBackgroundColor,
        theme.colors.surface,
      ),
    [resolvedBackgroundColor, theme.colors.surface],
  );

  const gradient = useMemo(() => {
    try {
      return extractGradientInfo(fill as ColorLike);
    } catch {
      return null;
    }
  }, [fill]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setSize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height },
      );
    }
  };

  const gradientPositions = useMemo(() => {
    if (!gradient) return null;
    return normalizeGradientStopPositions(
      gradient.colors.length,
      gradient.positions,
    ).map((position) => position / 100);
  }, [gradient]);

  const gradientPoints = useMemo(() => {
    if (!gradient || size.width <= 0 || size.height <= 0) return null;
    return angleToSkia(gradient.angle, size.width, size.height);
  }, [gradient, size.height, size.width]);

  return (
    <View
      pointerEvents="none"
      onLayout={onLayout}
      style={[StyleSheet.absoluteFill, style]}
    >
      {gradient && gradientPoints ? (
        size.width > 0 &&
        size.height > 0 && (
          <Canvas style={StyleSheet.absoluteFill}>
            <Rect dither x={0} y={0} width={size.width} height={size.height}>
              <SkiaLinearGradient
                start={vec(gradientPoints.start.x, gradientPoints.start.y)}
                end={vec(gradientPoints.end.x, gradientPoints.end.y)}
                colors={gradient.colors}
                positions={gradientPositions ?? undefined}
              />
            </Rect>
          </Canvas>
        )
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
      )}

      {backgroundImageUrl && size.width > 0 ? (
        fit === "fitWidth" ? (
          <FitWidthBackgroundImage
            uri={backgroundImageUrl}
            width={size.width}
            minHeight={firstScreenHeight}
          />
        ) : fit === "tile" || fit === "repeatDown" ? (
          <RepeatedBackgroundImage
            uri={backgroundImageUrl}
            fit={fit}
            width={size.width}
            height={size.height}
          />
        ) : (
          <ExpoImage
            source={{ uri: backgroundImageUrl }}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: size.width,
              height: size.width,
            }}
            contentFit="cover"
            contentPosition="top center"
            cachePolicy="memory-disk"
            recyclingKey={backgroundImageUrl}
          />
        )
      ) : null}
    </View>
  );
}
