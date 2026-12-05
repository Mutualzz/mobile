import { MessageToastCard } from "@components/Overlay/MessageToastCard";
import { useAppStore } from "@hooks/useStores";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import { Typography, useHasOpenSheets, useTheme } from "@mutualzz/ui-native";
import type { Toast } from "@stores/Toast.store";
import { observer } from "mobx-react-lite";
import {
  CheckCircleIcon,
  InfoIcon,
  WarningCircleIcon,
} from "phosphor-react-native";
import { useEffect, useMemo } from "react";
import { Platform, StyleSheet, View } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

const SWIPE_DISMISS_DISTANCE = 80;
const SWIPE_UP_DISMISS_DISTANCE = 32;
const SWIPE_RETURN_MS = 160;
const PROGRESS_BAR_HEIGHT = 3;

const ToastProgressBar = ({
  durationMs,
  timerStartedAt,
  color,
  reducedMotion,
}: {
  durationMs: number;
  timerStartedAt: number;
  color: string;
  reducedMotion: boolean;
}) => {
  const remaining = useSharedValue(1);

  useEffect(() => {
    const elapsed = Math.max(0, Date.now() - timerStartedAt);
    const left = Math.max(0, durationMs - elapsed);
    remaining.value = left / durationMs;
    remaining.value = withTiming(0, {
      duration: left,
      easing: Easing.linear,
    });
  }, [durationMs, timerStartedAt, remaining]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: remaining.value }],
  }));

  if (reducedMotion) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.progressBar, { backgroundColor: color }, barStyle]}
    />
  );
};

interface ToastCardProps {
  toast: Toast;
  reducedMotion: boolean;
  onDismiss: (id: number) => void;
}

const ToastCard = observer(
  ({ toast, reducedMotion, onDismiss }: ToastCardProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const offsetX = useSharedValue(0);
    const offsetY = useSharedValue(0);

    const dismissGesture = useMemo(() => {
      const dismiss = () => onDismiss(toast.id);
      const pan = Gesture.Pan()
        .minDistance(8)
        .onUpdate((event) => {
          offsetX.value = event.translationX;
          offsetY.value = Math.min(0, event.translationY);
        })
        .onEnd((event) => {
          if (
            Math.abs(event.translationX) > SWIPE_DISMISS_DISTANCE ||
            event.translationY < -SWIPE_UP_DISMISS_DISTANCE
          ) {
            scheduleOnRN(dismiss);
            return;
          }
          offsetX.value = withTiming(0, { duration: SWIPE_RETURN_MS });
          offsetY.value = withTiming(0, { duration: SWIPE_RETURN_MS });
        });
      const tap = Gesture.Tap()
        .runOnJS(true)
        .onEnd((_event, success) => {
          if (success) dismiss();
        });
      return Gesture.Exclusive(pan, tap);
    }, [offsetX, offsetY, onDismiss, toast.id]);

    const swipeStyle = useAnimatedStyle(() => ({
      opacity: 1 - Math.min(0.6, Math.abs(offsetX.value) / 200),
      transform: [{ translateX: offsetX.value }, { translateY: offsetY.value }],
    }));

    const icon =
      toast.kind === "success" ? (
        <CheckCircleIcon size={20} weight="fill" color={theme.colors.success} />
      ) : toast.kind === "error" ? (
        <WarningCircleIcon
          size={20}
          weight="fill"
          color={theme.colors.danger}
        />
      ) : (
        <InfoIcon size={20} weight="fill" color={theme.colors.info} />
      );

    const cardColors = {
      backgroundColor: dynamicElevation(
        theme.colors.surface,
        app.settings?.preferEmbossed ? 5 : 1,
      ),
      borderColor: formatColor(theme.colors.neutral, {
        lighten: 35,
        format: "hexa",
      }),
      boxShadow: `0 10px 30px ${formatColor(theme.colors.primary, {
        darken: 70,
        format: "hexa",
      })}`,
    };

    return (
      <Animated.View
        entering={reducedMotion ? undefined : FadeInUp.duration(180)}
        exiting={reducedMotion ? undefined : FadeOutUp.duration(150)}
        style={styles.cardWrapper}
      >
        {toast.kind === "message" && toast.chatMessage ? (
          <MessageToastCard
            chatMessage={toast.chatMessage}
            onDismiss={() => onDismiss(toast.id)}
          />
        ) : (
          <GestureDetector gesture={dismissGesture}>
            <Animated.View
              accessible
              accessibilityRole="alert"
              onAccessibilityTap={() => onDismiss(toast.id)}
              style={[styles.card, cardColors, swipeStyle]}
            >
              <View style={styles.cardClip}>
                <View style={styles.cardContent}>
                  {icon}
                  <Typography
                    level="body-sm"
                    textColor="primary"
                    style={styles.message}
                  >
                    {toast.message}
                  </Typography>
                </View>
                <ToastProgressBar
                  durationMs={toast.durationMs}
                  timerStartedAt={toast.timerStartedAt}
                  color={String(theme.colors.primary)}
                  reducedMotion={reducedMotion}
                />
              </View>
            </Animated.View>
          </GestureDetector>
        )}
      </Animated.View>
    );
  },
);

interface Props {
  placement: "window" | "sheet";
}

export const ToastViewport = observer(({ placement }: Props) => {
  const app = useAppStore();
  const insets = useSafeAreaInsets();
  const hasOpenSheets = useHasOpenSheets();
  const reducedMotion = app.settings?.reducedMotion ?? false;
  const toasts = app.toasts.toasts;

  const coveredBySheet =
    placement === "window" && Platform.OS === "android" && hasOpenSheets;
  if (coveredBySheet || toasts.length === 0) return null;

  return (
    <GestureHandlerRootView
      pointerEvents="box-none"
      style={[
        StyleSheet.absoluteFill,
        styles.viewport,
        { paddingTop: placement === "window" ? insets.top + 8 : 8 },
      ]}
    >
      {toasts.map((toast) => (
        <ToastCard
          key={toast.id}
          toast={toast}
          reducedMotion={reducedMotion}
          onDismiss={app.toasts.dismiss}
        />
      ))}
    </GestureHandlerRootView>
  );
});

const styles = StyleSheet.create({
  viewport: {
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 8,
  },
  cardWrapper: {
    width: "100%",
    maxWidth: 420,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
  },
  cardClip: {
    borderRadius: 11,
    overflow: "hidden",
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  progressBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: PROGRESS_BAR_HEIGHT,
    transformOrigin: "left",
  },
  message: {
    flexShrink: 1,
  },
});
