import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Paper as SolidPaper, Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { DesktopIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { RTCView } from "react-native-webrtc";
import { openStreamViewer } from "./streamViewerState";
import { useWatchStream } from "./useWatchStream";

interface ScreenShareTileProps {
  userId: string;
  name: string;
  width: number;
  height: number;
  borderRadius?: number;
}

export const ScreenShareTile = observer(
  ({
    userId,
    name,
    width,
    height,
    borderRadius = 16,
  }: ScreenShareTileProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const { watch, joining } = useWatchStream();
    const stream = app.voice.getScreenStreamForUser(userId);
    const streamURL = stream?.toURL?.() ?? null;
    const watching = app.voice.isWatchingScreenShare(userId);
    const openViewerGesture = useMemo(
      () =>
        Gesture.Tap()
          .runOnJS(true)
          .onEnd((_event, success) => {
            if (success) openStreamViewer(userId);
          }),
      [userId],
    );

    return (
      <View accessibilityLabel={`${name}, ${t("voice.controls.live")}`}>
        <SolidPaper
          variant="solid"
          color="neutral"
          style={[
            styles.tile,
            { width, height, borderRadius },
            streamURL ? styles.watchingTile : null,
          ]}
        >
          {streamURL ? (
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <RTCView
                streamURL={streamURL}
                style={StyleSheet.absoluteFill}
                objectFit="contain"
                zOrder={0}
              />
            </View>
          ) : (
            <View style={styles.placeholder}>
              <DesktopIcon
                size={36}
                weight="fill"
                color={theme.typography.colors.primary}
              />
              <Button
                style={{ alignSelf: "center" }}
                size="sm"
                color="success"
                disabled={
                  joining ||
                  watching ||
                  app.voice.connectionStatus !== "connected"
                }
                accessibilityLabel={`${t("voice.watchStream")}: ${name}`}
                onPress={() => void watch(userId)}
              >
                {t("voice.watchStream")}
              </Button>
            </View>
          )}
          <Paper
            variant="elevation"
            elevation={app.settings?.preferEmbossed ? 5 : 1}
            style={styles.nameChip}
          >
            <Typography level="label-sm" truncate="single" style={styles.name}>
              {name}
            </Typography>
            <SolidPaper
              variant="solid"
              color="success"
              style={styles.liveBadge}
            >
              <Typography level="label-xs" style={styles.liveText}>
                {t("voice.controls.live")}
              </Typography>
            </SolidPaper>
          </Paper>
          {streamURL ? (
            <GestureDetector gesture={openViewerGesture}>
              <View
                style={StyleSheet.absoluteFill}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`${t("voice.stage.fullScreen")}: ${name}`}
                onAccessibilityTap={() => openStreamViewer(userId)}
              />
            </GestureDetector>
          ) : null}
        </SolidPaper>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  tile: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  watchingTile: {
    backgroundColor: "#000",
  },
  placeholder: {
    alignItems: "center",
    gap: 12,
    padding: 8,
  },
  nameChip: {
    position: "absolute",
    top: 8,
    left: 8,
    maxWidth: "90%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    zIndex: 1,
  },
  name: {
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
});
