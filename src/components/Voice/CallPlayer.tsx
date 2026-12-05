import { IconButton } from "@components/IconButton";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useAppStore } from "@hooks/useStores";
import { Paper as SolidPaper, Typography } from "@mutualzz/ui-native";
import type { CallPlayerCorner } from "@stores/Voice.store";
import { observer } from "mobx-react-lite";
import { XIcon } from "phosphor-react-native";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { RTCView } from "react-native-webrtc";
import {
  hideCallPlayer,
  openCallViewer,
  type CallViewerTarget,
} from "./streamViewerState";

const PLAYER_WIDTH = 176;
const PLAYER_HEIGHT = 99;
const AREA_EDGE = 12;
const AREA_TOP_OFFSET = 56;
const AREA_BOTTOM_OFFSET = 72;
const SNAP_DURATION_MS = 160;
const VIEWER_TEXT_COLOR = "#ffffff";

interface PlayerPosition {
  left: number;
  top: number;
}

interface AreaSize {
  width: number;
  height: number;
}

const clampToArea = (position: PlayerPosition, area: AreaSize) => {
  "worklet";
  return {
    left: Math.max(0, Math.min(position.left, area.width - PLAYER_WIDTH)),
    top: Math.max(0, Math.min(position.top, area.height - PLAYER_HEIGHT)),
  };
};

const positionInCorner = (corner: CallPlayerCorner, area: AreaSize) => {
  "worklet";
  const onRight = corner === "topRight" || corner === "bottomRight";
  const onBottom = corner === "bottomLeft" || corner === "bottomRight";
  return clampToArea(
    { left: onRight ? area.width : 0, top: onBottom ? area.height : 0 },
    area,
  );
};

const nearestCorner = (
  position: PlayerPosition,
  area: AreaSize,
): CallPlayerCorner => {
  "worklet";
  const onRight = position.left + PLAYER_WIDTH / 2 > area.width / 2;
  const onBottom = position.top + PLAYER_HEIGHT / 2 > area.height / 2;
  if (onBottom) return onRight ? "bottomRight" : "bottomLeft";
  return onRight ? "topRight" : "topLeft";
};

interface CallPlayerProps {
  target: CallViewerTarget;
  streamURL: string;
  name: string;
}

export const CallPlayer = observer(
  ({ target, streamURL, name }: CallPlayerProps) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const insets = useSafeAreaInsets();
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    const reducedMotion = usePrefersReducedMotion();
    const isScreen = target.kind === "screen";

    const areaTop = insets.top + AREA_TOP_OFFSET;
    const area = useMemo(
      () => ({
        width: windowWidth - AREA_EDGE * 2,
        height: windowHeight - areaTop - insets.bottom - AREA_BOTTOM_OFFSET,
      }),
      [windowWidth, windowHeight, areaTop, insets.bottom],
    );

    const corner = app.voice.callPlayerCorner;
    const start = positionInCorner(corner, area);
    const left = useSharedValue(start.left);
    const top = useSharedValue(start.top);
    const dragStartLeft = useSharedValue(0);
    const dragStartTop = useSharedValue(0);

    useEffect(() => {
      const resting = positionInCorner(corner, area);
      left.value = resting.left;
      top.value = resting.top;
    }, [corner, area, left, top]);

    const gesture = useMemo(() => {
      const snapDuration = reducedMotion ? 0 : SNAP_DURATION_MS;
      const pan = Gesture.Pan()
        .minDistance(6)
        .onStart(() => {
          dragStartLeft.value = left.value;
          dragStartTop.value = top.value;
        })
        .onUpdate((event) => {
          const dragged = clampToArea(
            {
              left: dragStartLeft.value + event.translationX,
              top: dragStartTop.value + event.translationY,
            },
            area,
          );
          left.value = dragged.left;
          top.value = dragged.top;
        })
        .onEnd(() => {
          const dropped = nearestCorner(
            { left: left.value, top: top.value },
            area,
          );
          const resting = positionInCorner(dropped, area);
          left.value = withTiming(resting.left, { duration: snapDuration });
          top.value = withTiming(resting.top, { duration: snapDuration });
          scheduleOnRN(app.voice.setCallPlayerCorner, dropped);
        });
      const tap = Gesture.Tap()
        .runOnJS(true)
        .onEnd((_event, success) => {
          if (success) openCallViewer(target);
        });
      return Gesture.Exclusive(pan, tap);
    }, [
      app.voice.setCallPlayerCorner,
      area,
      dragStartLeft,
      dragStartTop,
      left,
      reducedMotion,
      target,
      top,
    ]);

    const positionStyle = useAnimatedStyle(() => ({
      transform: [{ translateX: left.value }, { translateY: top.value }],
    }));

    return (
      <GestureHandlerRootView style={styles.overlay} pointerEvents="box-none">
        <View
          pointerEvents="box-none"
          style={[
            styles.area,
            { top: areaTop, width: area.width, height: area.height },
          ]}
        >
          <Animated.View style={[styles.player, positionStyle]}>
            <GestureDetector gesture={gesture}>
              <View
                style={StyleSheet.absoluteFill}
                accessible
                accessibilityRole="button"
                accessibilityLabel={
                  isScreen ? `${name}, ${t("voice.controls.live")}` : name
                }
                accessibilityHint={t("voice.stage.fullScreen")}
                onAccessibilityTap={() => openCallViewer(target)}
              >
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                  <RTCView
                    streamURL={streamURL}
                    style={StyleSheet.absoluteFill}
                    objectFit={isScreen ? "contain" : "cover"}
                    zOrder={1}
                  />
                </View>
                <View style={styles.label} pointerEvents="none">
                  <Typography
                    level="label-xs"
                    truncate="single"
                    style={styles.labelText}
                  >
                    {name}
                  </Typography>
                  {isScreen ? (
                    <SolidPaper
                      variant="solid"
                      color="success"
                      style={styles.liveBadge}
                    >
                      <Typography level="label-xs" style={styles.liveText}>
                        {t("voice.controls.live")}
                      </Typography>
                    </SolidPaper>
                  ) : null}
                </View>
              </View>
            </GestureDetector>
            <View style={styles.closeButton}>
              <IconButton
                variant="plain"
                size="sm"
                accessibilityLabel={t("voice.stage.hidePlayer")}
                hitSlop={8}
                onPress={hideCallPlayer}
              >
                <XIcon size={14} color={VIEWER_TEXT_COLOR} weight="bold" />
              </IconButton>
            </View>
          </Animated.View>
        </View>
      </GestureHandlerRootView>
    );
  },
);

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
  },
  area: {
    position: "absolute",
    left: AREA_EDGE,
  },
  player: {
    position: "absolute",
    top: 0,
    left: 0,
    width: PLAYER_WIDTH,
    height: PLAYER_HEIGHT,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.45)",
  },
  label: {
    position: "absolute",
    left: 6,
    bottom: 6,
    maxWidth: PLAYER_WIDTH - 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  labelText: {
    color: VIEWER_TEXT_COLOR,
    flexShrink: 1,
  },
  liveBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  liveText: {
    letterSpacing: 0.5,
  },
  closeButton: {
    position: "absolute",
    top: 4,
    right: 4,
    borderRadius: 999,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
});
