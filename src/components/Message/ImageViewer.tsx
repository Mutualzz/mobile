import { IconButton } from "@components/IconButton";
import type { APIAttachment } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { formatBytes } from "@utils/attachments";
import { Image } from "expo-image";
import { XIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Modal, StyleSheet, useWindowDimensions } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { AttachmentDownloadButton } from "./AttachmentDownloadButton";

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2;
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 900;
const VIEWER_TEXT_COLOR = "#ffffff";

interface Props {
  attachment: APIAttachment;
  onClose: () => void;
}

export const ImageViewer = ({ attachment, onClose }: Props) => {
  const { t } = useTranslation("common");
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);
  const dismissY = useSharedValue(0);

  const resetZoom = () => {
    "worklet";
    scale.value = withTiming(1);
    savedScale.value = 1;
    translateX.value = withTiming(0);
    translateY.value = withTiming(0);
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = Math.min(
        Math.max(savedScale.value * event.scale, 1),
        MAX_SCALE,
      );
    })
    .onEnd(() => {
      if (scale.value < 1.05) {
        resetZoom();
        return;
      }
      savedScale.value = scale.value;
    });

  const panGesture = Gesture.Pan()
    .averageTouches(true)
    .onUpdate((event) => {
      if (savedScale.value > 1) {
        translateX.value = savedTranslateX.value + event.translationX;
        translateY.value = savedTranslateY.value + event.translationY;
        return;
      }
      dismissY.value = event.translationY;
    })
    .onEnd((event) => {
      if (savedScale.value > 1) {
        savedTranslateX.value = translateX.value;
        savedTranslateY.value = translateY.value;
        return;
      }
      if (
        Math.abs(event.translationY) > DISMISS_DISTANCE ||
        Math.abs(event.velocityY) > DISMISS_VELOCITY
      ) {
        scheduleOnRN(onClose);
        return;
      }
      dismissY.value = withSpring(0);
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (savedScale.value > 1) {
        resetZoom();
        return;
      }
      scale.value = withTiming(DOUBLE_TAP_SCALE);
      savedScale.value = DOUBLE_TAP_SCALE;
    });

  const viewerGesture = Gesture.Simultaneous(
    pinchGesture,
    panGesture,
    doubleTapGesture,
  );

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value + dismissY.value },
      { scale: scale.value },
    ],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.abs(dismissY.value),
      [0, DISMISS_DISTANCE * 2],
      [1, 0.3],
      "clamp",
    ),
  }));

  const imageWidth = windowWidth;
  const imageHeight = windowHeight - insets.top - insets.bottom - 120;
  const source = attachment.original ?? attachment;
  const label = source.filename?.trim() || t("a11y.imageAttachment");

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
        />
        <Box
          style={[
            styles.header,
            { paddingTop: insets.top + 8, paddingRight: insets.right + 8 },
          ]}
        >
          <IconButton
            variant="plain"
            accessibilityLabel={t("close")}
            hitSlop={8}
            onPress={onClose}
          >
            <XIcon size={22} color={VIEWER_TEXT_COLOR} weight="bold" />
          </IconButton>
        </Box>
        <GestureDetector gesture={viewerGesture}>
          <Animated.View style={[styles.imageArea, imageStyle]}>
            <Image
              source={{ uri: attachment.url }}
              style={{ width: imageWidth, height: imageHeight }}
              contentFit="contain"
              accessibilityLabel={label}
            />
          </Animated.View>
        </GestureDetector>
        <Box
          style={[
            styles.footer,
            {
              paddingBottom: insets.bottom + 12,
              paddingHorizontal: insets.left + 16,
            },
          ]}
        >
          <Typography
            level="body-sm"
            truncate="single"
            style={[styles.footerText, styles.fileName]}
          >
            {source.filename}
          </Typography>
          <Typography level="body-sm" style={styles.footerText}>
            ·
          </Typography>
          <Typography level="body-sm" style={styles.footerText}>
            {formatBytes(source.size)}
          </Typography>
          <AttachmentDownloadButton
            attachment={attachment}
            iconSize={18}
            color={VIEWER_TEXT_COLOR}
          />
        </Box>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  backdrop: {
    backgroundColor: "rgba(0, 0, 0, 0.92)",
  },
  header: {
    flexDirection: "row",
    justifyContent: "flex-end",
    zIndex: 2,
  },
  imageArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingTop: 12,
    zIndex: 2,
  },
  footerText: {
    color: VIEWER_TEXT_COLOR,
    opacity: 0.8,
  },
  fileName: {
    flexShrink: 1,
  },
});
