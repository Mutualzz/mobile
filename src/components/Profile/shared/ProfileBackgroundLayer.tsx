import { ProfileBlockImage } from "@components/Profile/shared/ProfileBlockImage";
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
  Mask,
  Rect,
  Image as SkiaImage,
  LinearGradient as SkiaLinearGradient,
  rect,
  useImage,
  vec,
} from "@shopify/react-native-skia";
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
  style?: StyleProp<ViewStyle>;
}

const FIT_WIDTH_FADE_START = 0.8;

interface FittedImageProps {
  uri: string;
  fit: Exclude<ProfileBackgroundImageFit, "fill">;
  width: number;
  height: number;
}

function FittedBackgroundImage({ uri, fit, width, height }: FittedImageProps) {
  const image = useImage(uri);
  if (!image || width <= 0 || height <= 0) return null;

  const imageWidth = image.width();
  const imageHeight = image.height();
  const scaledHeight = (width * imageHeight) / imageWidth;

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {fit === "fitWidth" ? (
        <Mask
          mode="alpha"
          mask={
            <Rect x={0} y={0} width={width} height={scaledHeight}>
              <SkiaLinearGradient
                start={vec(0, 0)}
                end={vec(0, scaledHeight)}
                colors={["black", "black", "transparent"]}
                positions={[0, FIT_WIDTH_FADE_START, 1]}
              />
            </Rect>
          }
        >
          <SkiaImage
            image={image}
            x={0}
            y={0}
            width={width}
            height={scaledHeight}
            fit="fill"
          />
        </Mask>
      ) : (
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
      )}
    </Canvas>
  );
}

export function ProfileBackgroundLayer({
  profile,
  backgroundColor,
  backgroundImage,
  backgroundImageFit,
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

      {backgroundImageUrl && fit && fit !== "fill" ? (
        <FittedBackgroundImage
          uri={backgroundImageUrl}
          fit={fit}
          width={size.width}
          height={size.height}
        />
      ) : backgroundImageUrl ? (
        <ProfileBlockImage
          uri={backgroundImageUrl}
          assetHash={backgroundImageSource}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : null}
    </View>
  );
}
