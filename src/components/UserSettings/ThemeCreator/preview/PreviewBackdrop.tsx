import { WallpaperImage } from "@components/Wallpaper/WallpaperImage";
import {
  dynamicElevation,
  extractGradientInfo,
  formatColor,
  resolveWallpaperDimOverlay,
  resolveWallpaperScrim,
  resolveWallpaperSettings,
} from "@mutualzz/ui-core";
import { angleToSkia, useTheme } from "@mutualzz/ui-native";
import { Canvas, LinearGradient, Rect, vec } from "@shopify/react-native-skia";
import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

interface Props {
  embossed: boolean;
}

export const PreviewBackdrop = ({ embossed }: Props) => {
  const { theme } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const backgroundImageUrl = theme.backgroundImageUrl;
  const gradient = extractGradientInfo(theme.colors.background);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height
        ? current
        : { width, height },
    );
  };

  if (backgroundImageUrl) {
    const settings = resolveWallpaperSettings(theme);

    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: formatColor(
                gradient ? theme.colors.surface : theme.colors.background,
              ),
            },
          ]}
        />
        <WallpaperImage
          uri={backgroundImageUrl}
          brightness={settings.brightness}
          saturation={settings.saturation}
          blur={settings.blur}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: resolveWallpaperDimOverlay(theme) },
          ]}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: resolveWallpaperScrim(theme) },
          ]}
        />
      </View>
    );
  }

  if (!gradient) {
    return (
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: embossed
              ? dynamicElevation(theme.colors.surface, 2)
              : formatColor(theme.colors.background),
          },
        ]}
      />
    );
  }

  const { start, end } = angleToSkia(gradient.angle, size.width, size.height);

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={handleLayout}
    >
      {size.width > 0 ? (
        <Canvas style={StyleSheet.absoluteFill}>
          <Rect dither x={0} y={0} width={size.width} height={size.height}>
            <LinearGradient
              start={vec(start.x, start.y)}
              end={vec(end.x, end.y)}
              colors={gradient.colors.map((color) => formatColor(color))}
              positions={
                gradient.positions.length === gradient.colors.length
                  ? gradient.positions
                  : undefined
              }
            />
          </Rect>
        </Canvas>
      ) : null}
    </View>
  );
};
