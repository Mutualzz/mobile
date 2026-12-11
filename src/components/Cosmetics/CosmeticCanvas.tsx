import {
  Canvas,
  createPicture,
  Picture,
  type SkCanvas,
} from "@shopify/react-native-skia";
import { useEffect } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import {
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
} from "react-native-reanimated";

export type CosmeticDrawer = (canvas: SkCanvas, timeMs: number) => void;

export const CosmeticCanvas = ({
  width,
  height,
  animate,
  draw,
  style,
}: {
  width: number;
  height: number;
  animate: boolean;
  draw: CosmeticDrawer;
  style?: StyleProp<ViewStyle>;
}) => {
  const timeMs = useSharedValue(0);
  const frameCallback = useFrameCallback((frame) => {
    timeMs.value = frame.timeSinceFirstFrame;
  }, animate);

  useEffect(() => {
    frameCallback.setActive(animate);
  }, [animate, frameCallback]);

  const picture = useDerivedValue(() => {
    const time = animate ? timeMs.value : 0;
    return createPicture((canvas) => draw(canvas, time), { width, height });
  }, [animate, draw, width, height]);

  return (
    <View pointerEvents="none" style={[{ width, height }, style]}>
      <Canvas style={{ width, height }}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
};
