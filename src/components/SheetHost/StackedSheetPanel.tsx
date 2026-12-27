import { useAppStore } from "@hooks/useStores";
import {
  SheetSurfaceFill,
  useSheetSurface,
  useTheme,
} from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const SCRIM_COLOR = "rgba(0,0,0,0.5)";
const PANEL_RADIUS = 24;
const DISMISS_DISTANCE = 80;
const DISMISS_VELOCITY = 800;
const DRAG_ACTIVATION = 10;
const HEADER_DRAG_HEIGHT = 68;

interface StackedSheetPanelProps {
  visible: boolean;
  dismissible: boolean;
  transparent?: boolean;
  headerDragOnly?: boolean;
  onClose: () => void;
}

export const StackedSheetPanel = observer(function StackedSheetPanel({
  visible,
  dismissible,
  transparent = false,
  headerDragOnly = false,
  onClose,
  children,
}: PropsWithChildren<StackedSheetPanelProps>) {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("common");
  const { color: surfaceColor, gradient } = useSheetSurface();
  const systemReducedMotion = useReducedMotion();
  const reducedMotion =
    Boolean(app.settings?.reducedMotion) || systemReducedMotion;
  const dragOffset = useSharedValue(0);

  const dragGesture = Gesture.Pan()
    .enabled(dismissible)
    .hitSlop(headerDragOnly ? { top: 0, height: HEADER_DRAG_HEIGHT } : 0)
    .activeOffsetY(DRAG_ACTIVATION)
    .failOffsetY(-DRAG_ACTIVATION)
    .failOffsetX([-DRAG_ACTIVATION * 2, DRAG_ACTIVATION * 2])
    .onUpdate((event) => {
      dragOffset.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (
        event.translationY > DISMISS_DISTANCE ||
        event.velocityY > DISMISS_VELOCITY
      ) {
        scheduleOnRN(onClose);
        return;
      }
      dragOffset.value = withSpring(0);
    });

  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragOffset.value }],
  }));

  if (!visible) return null;

  return (
    <View style={styles.layer} pointerEvents="box-none">
      <Animated.View
        entering={reducedMotion ? undefined : FadeIn.duration(180)}
        exiting={reducedMotion ? undefined : FadeOut.duration(160)}
        style={styles.scrim}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t("close")}
          onPress={dismissible ? onClose : undefined}
        />
      </Animated.View>
      <GestureDetector gesture={dragGesture}>
        <Animated.View
          entering={reducedMotion ? FadeIn.duration(120) : SlideInDown}
          exiting={reducedMotion ? FadeOut.duration(120) : SlideOutDown}
          accessibilityViewIsModal
          style={[
            styles.panel,
            { backgroundColor: transparent ? "transparent" : surfaceColor },
            dragStyle,
          ]}
        >
          {gradient && !transparent ? (
            <SheetSurfaceFill withBase={false} />
          ) : null}
          <View style={styles.handleArea}>
            <View
              style={[
                styles.handle,
                { backgroundColor: theme.typography.colors.muted },
              ]}
            />
          </View>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
});

const styles = StyleSheet.create({
  layer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "flex-end",
  },
  scrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: SCRIM_COLOR,
  },
  panel: {
    maxHeight: "100%",
    borderTopLeftRadius: PANEL_RADIUS,
    borderTopRightRadius: PANEL_RADIUS,
    overflow: "hidden",
  },
  handleArea: {
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 6,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    opacity: 0.5,
  },
});
