import {
  Blur,
  Canvas,
  ColorMatrix,
  Image as SkiaImage,
  useImage,
} from "@shopify/react-native-skia";
import { useState } from "react";
import { Image, StyleSheet, View, type LayoutChangeEvent } from "react-native";

const LUMINANCE_RED = 0.2126;
const LUMINANCE_GREEN = 0.7152;
const LUMINANCE_BLUE = 0.0722;
const MIN_OPACITY = 0.2;

const saturationMatrix = (saturationPercent: number) => {
  const amount = saturationPercent / 100;
  const inverse = 1 - amount;
  const red = LUMINANCE_RED * inverse;
  const green = LUMINANCE_GREEN * inverse;
  const blue = LUMINANCE_BLUE * inverse;

  return [
    [red + amount, green, blue, 0, 0],
    [red, green + amount, blue, 0, 0],
    [red, green, blue + amount, 0, 0],
    [0, 0, 0, 1, 0],
  ].flat();
};

interface Props {
  uri: string;
  brightness: number;
  saturation: number;
  blur: number;
}

const SkiaWallpaper = ({
  uri,
  saturation,
  blur,
  opacity,
}: Omit<Props, "brightness"> & { opacity: number }) => {
  const image = useImage(uri);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height
        ? current
        : { width, height },
    );
  };

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={handleLayout}
    >
      {image && size.width > 0 ? (
        <Canvas style={StyleSheet.absoluteFill}>
          <SkiaImage
            image={image}
            fit="cover"
            x={0}
            y={0}
            width={size.width}
            height={size.height}
            opacity={opacity}
          >
            <ColorMatrix matrix={saturationMatrix(saturation)} />
            {blur > 0 ? <Blur blur={blur / 2} mode="clamp" /> : null}
          </SkiaImage>
        </Canvas>
      ) : null}
    </View>
  );
};

export const WallpaperImage = ({
  uri,
  brightness,
  saturation,
  blur,
}: Props) => {
  const opacity = Math.min(Math.max(brightness / 100, MIN_OPACITY), 1);

  if (saturation !== 100) {
    return (
      <SkiaWallpaper
        uri={uri}
        saturation={saturation}
        blur={blur}
        opacity={opacity}
      />
    );
  }

  return (
    <Image
      source={{ uri }}
      resizeMode="cover"
      blurRadius={blur}
      style={[StyleSheet.absoluteFill, { opacity }]}
    />
  );
};
