import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const FADE_DURATION_MS = 2000;

export const JumpHighlight = () => {
  const { theme } = useTheme();
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withTiming(0, {
      duration: FADE_DURATION_MS,
      easing: Easing.out(Easing.ease),
    });
  }, [opacity]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: formatColor(theme.colors.info, {
            alpha: 50,
            format: "hexa",
          }),
        },
        fadeStyle,
      ]}
    />
  );
};
