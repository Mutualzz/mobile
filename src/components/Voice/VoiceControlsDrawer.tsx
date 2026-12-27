import { useLatestRef } from "@hooks/useLatestRef";
import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { Paper } from "@components/Paper";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSpaceInvitePage } from "@components/Space/SpaceInvitePage";
import { useSpaceModeratedPage } from "@components/Voice/SpaceModeratedPage";
import { useVoiceOutputRows } from "@components/Voice/VoiceOutputButton";
import { useOpenChannel } from "@hooks/useOpenChannel";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import {
  ChatCircleIcon,
  HeadphonesIcon,
  UserPlusIcon,
  WaveformIcon,
} from "phosphor-react-native";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import {
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const DRAWER_MAX_RATIO = 0.55;
const FLING_VELOCITY = 400;
const TAP_DISTANCE = 4;
const SETTLE_DURATION = 220;

function clampProgress(value: number) {
  "worklet";
  return Math.min(1, Math.max(0, value));
}

function snapTarget(
  progress: number,
  velocityY: number,
  translationY: number,
  wasExpanded: boolean,
) {
  "worklet";
  if (Math.abs(translationY) < TAP_DISTANCE) return wasExpanded ? 0 : 1;
  if (velocityY < -FLING_VELOCITY) return 1;
  if (velocityY > FLING_VELOCITY) return 0;
  return progress > 0.5 ? 1 : 0;
}

interface HandleProps {
  progress: SharedValue<number>;
  maxHeight: SharedValue<number>;
  onSettle: (target: number) => void;
  children: ReactNode;
}

const GestureHandle = ({
  progress,
  maxHeight,
  onSettle,
  children,
}: HandleProps) => {
  const startProgress = useSharedValue(0);
  const onSettleRef = useLatestRef(onSettle);

  const gesture = useMemo(() => {
    const settle = (target: number) => onSettleRef.current(target);
    return Gesture.Pan()
      .minDistance(0)
      .shouldCancelWhenOutside(false)
      .onBegin(() => {
        "worklet";
        startProgress.value = progress.value;
      })
      .onUpdate((event) => {
        "worklet";
        if (maxHeight.value <= 0) return;
        progress.value = clampProgress(
          startProgress.value - event.translationY / maxHeight.value,
        );
      })
      .onEnd((event) => {
        "worklet";
        runOnJS(settle)(
          snapTarget(
            progress.value,
            event.velocityY,
            event.translationY,
            startProgress.value > 0.5,
          ),
        );
      });
  }, [maxHeight, progress, startProgress, onSettleRef]);

  return (
    <GestureDetector gesture={gesture}>
      <View>{children}</View>
    </GestureDetector>
  );
};

const ResponderHandle = ({
  progress,
  maxHeight,
  onSettle,
  children,
}: HandleProps) => {
  const startProgress = useRef(0);
  const onSettleRef = useLatestRef(onSettle);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startProgress.current = progress.value;
        },
        onPanResponderMove: (_, gestureState) => {
          if (maxHeight.value <= 0) return;
          progress.value = clampProgress(
            startProgress.current - gestureState.dy / maxHeight.value,
          );
        },
        onPanResponderRelease: (_, gestureState) =>
          onSettleRef.current(
            snapTarget(
              progress.value,
              gestureState.vy * 1000,
              gestureState.dy,
              startProgress.current > 0.5,
            ),
          ),
      }),
    [maxHeight, progress, onSettleRef],
  );

  return <View {...responder.panHandlers}>{children}</View>;
};

const DrawerHandle = Platform.OS === "ios" ? GestureHandle : ResponderHandle;

const VoiceDrawerOptions = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const page = useSheetPage();
  const openChannel = useOpenChannel();
  const openInvitePage = useSpaceInvitePage();
  const openSpaceModerated = useSpaceModeratedPage();
  const outputRows = useVoiceOutputRows();
  const { voice } = app;
  const channel = voice.currentChannelId
    ? app.channels.get(voice.currentChannelId)
    : undefined;
  const space = channel?.space;
  const deafened = voice.effectiveSelfDeaf;
  const noisePending = voice.noiseSuppressionPending;

  const openChat = async () => {
    if (!channel) return;
    await page.close();
    openChannel(channel);
  };

  const toggleDeafen = () => {
    if (voice.spaceDeaf) {
      openSpaceModerated("deafened");
      return;
    }
    voice.setDeaf(!voice.selfDeaf);
  };

  return (
    <SheetSections>
      {channel ? (
        <SheetSection>
          <SheetRow
            label={t("voice.openChat")}
            icon={ChatCircleIcon}
            caret
            onPress={() => void openChat()}
          />
          {space ? (
            <SheetRow
              label={t("voice.invite")}
              icon={UserPlusIcon}
              caret
              onPress={() => openInvitePage(space, channel)}
            />
          ) : null}
        </SheetSection>
      ) : null}
      <SheetSection label={t("voice.controls.voiceVideoSettings")}>
        <SheetRow
          label={
            voice.spaceDeaf
              ? t("voice.controls.spaceDeafened")
              : t("voice.controls.deafen")
          }
          description={t("voice.controls.deafenDescription")}
          icon={deafened ? HeadphonesOffIcon : HeadphonesIcon}
          switchValue={deafened}
          onPress={toggleDeafen}
        />
        <SheetRow
          label={t("voice.controls.noiseSuppression")}
          description={
            noisePending
              ? t("voice.controls.noiseSuppressionApplying")
              : t("voice.controls.noiseSuppressionDescription")
          }
          icon={WaveformIcon}
          switchValue={voice.noiseSuppression}
          disabled={noisePending}
          onPress={() =>
            void voice.setNoiseSuppression(!voice.noiseSuppression)
          }
        />
      </SheetSection>
      {voice.audioRouteAvailable ? (
        <SheetSection label={t("voice.controls.audioOutput")}>
          {outputRows}
        </SheetSection>
      ) : null}
    </SheetSections>
  );
});

export const VoiceControlsDrawer = observer(
  ({
    progress,
    children,
  }: {
    progress: SharedValue<number>;
    children: ReactNode;
  }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("common");
    const { height: windowHeight } = useWindowDimensions();
    const systemReducedMotion = useReducedMotion();
    const reducedMotion =
      systemReducedMotion || (app.settings?.reducedMotion ?? false);
    const [contentHeight, setContentHeight] = useState(0);
    const [expanded, setExpanded] = useState(false);
    const maxHeight = useSharedValue(0);
    const drawerHeight = Math.min(
      contentHeight,
      Math.round(windowHeight * DRAWER_MAX_RATIO),
    );

    useEffect(() => {
      maxHeight.value = drawerHeight;
    }, [drawerHeight, maxHeight]);

    useEffect(
      () => () => {
        progress.value = 0;
      },
      [progress],
    );

    const settle = useCallback(
      (target: number) => {
        progress.value = reducedMotion
          ? target
          : withTiming(target, { duration: SETTLE_DURATION });
        setExpanded(target === 1);
      },
      [progress, reducedMotion],
    );

    const drawerStyle = useAnimatedStyle(() => ({
      height: progress.value * maxHeight.value,
      opacity: progress.value,
    }));

    return (
      <Paper
        variant="elevation"
        elevation={app.settings?.preferEmbossed ? 5 : 2}
        px={2}
        pb={2}
        style={styles.panel}
      >
        <DrawerHandle
          progress={progress}
          maxHeight={maxHeight}
          onSettle={settle}
        >
          <Box
            pt={2}
            pb={2}
            accessible
            accessibilityRole="button"
            accessibilityLabel={t("a11y.moreOptions")}
            accessibilityState={{ expanded }}
            accessibilityActions={[{ name: "activate" }]}
            onAccessibilityAction={() => settle(expanded ? 0 : 1)}
            style={styles.handleArea}
          >
            <View
              style={[
                styles.handleBar,
                {
                  backgroundColor: formatColor(
                    theme.typography.colors.primary,
                    { alpha: 30, format: "hexa" },
                  ),
                },
              ]}
            />
          </Box>
        </DrawerHandle>
        <Box gap={2} style={styles.row}>
          {children}
        </Box>
        <Animated.View
          style={[styles.drawer, drawerStyle]}
          accessibilityElementsHidden={!expanded}
          importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}
          pointerEvents={expanded ? "auto" : "none"}
        >
          <ScrollView
            style={{ height: drawerHeight }}
            scrollEnabled={contentHeight > drawerHeight}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            onContentSizeChange={(_, height) => setContentHeight(height)}
          >
            <Box pt={4}>
              <VoiceDrawerOptions />
            </Box>
          </ScrollView>
        </Animated.View>
      </Paper>
    );
  },
);

const styles = StyleSheet.create({
  panel: {
    borderRadius: 28,
  },
  handleArea: {
    alignItems: "center",
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  drawer: {
    overflow: "hidden",
  },
});
