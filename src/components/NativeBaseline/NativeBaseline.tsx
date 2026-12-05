import { WallpaperImage } from "@components/Wallpaper/WallpaperImage";
import {
  dynamicElevation,
  extractGradientInfo,
  resolveWallpaperDimOverlay,
  resolveWallpaperScrim,
  resolveWallpaperSettings,
} from "@mutualzz/ui-core";
import {
  Canvas,
  Rect,
  LinearGradient as SkiaLinearGradient,
  vec,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { observer } from "mobx-react-lite";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import type { NativeBaselineProps } from "./NativeBaseline.types";
import { useTheme, angleToSkia } from "@mutualzz/ui-native";
import { useAppStore } from "@hooks/useStores";

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
  },
});

const DEFAULT_SAFE_AREA_EDGES: Edge[] = ["top", "left", "right"];

const NativeBaseline = observer(
  ({
    children,
    safeAreaEdges = DEFAULT_SAFE_AREA_EDGES,
  }: NativeBaselineProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const highContrast = app.settings?.highContrast ?? false;
    const { width, height } = useWindowDimensions();
    const backgroundImageUrl = theme.backgroundImageUrl;
    const settings = useMemo(
      () => resolveWallpaperSettings(theme),
      [
        theme.wallpaper,
        theme.type,
        theme.colors.background,
        theme.colors.surface,
      ],
    );

    const bg = useMemo(
      () => theme.colors.background,
      [theme.colors.background],
    );

    const gradient = useMemo(() => {
      try {
        return extractGradientInfo(bg);
      } catch {
        return null;
      }
    }, [bg]);

    const portraitStretch = useMemo(() => {
      if (height <= width) return 1;
      const ratio = height / width;
      return Math.min(1.5, 1 + (ratio - 1) * 0.35);
    }, [width, height]);

    const gradientStops = useMemo(() => {
      if (!gradient || portraitStretch <= 1) return gradient;

      const shift = (portraitStretch - 1) * 0.22;
      return {
        ...gradient,
        positions: gradient.positions.map((position) =>
          Math.min(1, position + shift * (1 - position)),
        ),
      };
    }, [gradient, portraitStretch]);

    const activeGradient = gradientStops ?? gradient;
    const gradientLine = activeGradient
      ? angleToSkia(activeGradient.angle, width, height)
      : null;

    const solidBackground =
      !backgroundImageUrl && !activeGradient
        ? {
            backgroundColor: app.settings?.preferEmbossed
              ? dynamicElevation(theme.colors.surface, 2)
              : theme.colors.background,
            ...(highContrast
              ? { borderWidth: 1, borderColor: theme.colors.neutral }
              : {}),
          }
        : null;

    const backgroundLayer = backgroundImageUrl ? (
      <>
        <WallpaperImage
          uri={backgroundImageUrl}
          brightness={settings.brightness}
          saturation={settings.saturation}
          blur={settings.blur}
        />
        <View
          style={[
            styles.overlay,
            { backgroundColor: resolveWallpaperDimOverlay(theme) },
          ]}
        />
        <View
          style={[
            styles.overlay,
            { backgroundColor: resolveWallpaperScrim(theme) },
          ]}
        />
      </>
    ) : activeGradient && gradientLine && width > 0 && height > 0 ? (
      <Canvas style={StyleSheet.absoluteFill}>
        <Rect dither x={0} y={0} width={width} height={height}>
          <SkiaLinearGradient
            start={vec(gradientLine.start.x, gradientLine.start.y)}
            end={vec(gradientLine.end.x, gradientLine.end.y)}
            colors={activeGradient.colors}
            positions={activeGradient.positions}
          />
        </Rect>
      </Canvas>
    ) : null;

    return (
      <GestureHandlerRootView style={styles.fill}>
        <View style={[styles.fill, solidBackground]}>
          <View pointerEvents="none" style={styles.overlay}>
            {backgroundLayer}
          </View>
          <SafeAreaView edges={safeAreaEdges} style={styles.fill}>
            {children}
          </SafeAreaView>
        </View>
      </GestureHandlerRootView>
    );
  },
);

NativeBaseline.displayName = "NativeBaseline";

export { NativeBaseline };
