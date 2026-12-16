import { IconButton } from "@components/IconButton";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import {
  Paper as SolidPaper,
  Slider,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import {
  DesktopIcon,
  DeviceRotateIcon,
  EyeSlashIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  XIcon,
} from "phosphor-react-native";
import { useEffect, useMemo, useState } from "react";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import { useTranslation } from "react-i18next";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { RTCView } from "react-native-webrtc";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CallPlayer } from "./CallPlayer";
import {
  clearCallFocus,
  closeCallViewer,
  getCallFocusTarget,
  getCallViewerTarget,
  isCallPageOpen,
  isCallPlayerHidden,
  openCameraViewer,
  openStreamViewer,
  type CallViewerKind,
  type CallViewerTarget,
} from "./streamViewerState";
import { useWatchStream } from "./useWatchStream";

const VIEWER_TEXT_COLOR = "#ffffff";
const MIN_VOLUME = 0;
const MAX_VOLUME = 200;
const STRIP_TILE_WIDTH = 128;
const STRIP_TILE_HEIGHT = 72;
const STRIP_AVATAR_SIZE = 40;
const FOCUSED_AVATAR_SIZE = 128;
const SPEAKING_RING_WIDTH = 2;

interface ViewerTile {
  key: string;
  kind: CallViewerKind;
  userId: string;
}

const useParticipant = (userId: string) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const isSelf = app.account?.id === userId;
  const voiceState = app.voiceStates.get(userId);
  const space = voiceState?.spaceId
    ? app.spaces.get(voiceState.spaceId)
    : undefined;
  const member = space?.members.get(userId);
  const user =
    member?.user ?? app.users.get(userId) ?? (isSelf ? app.account : null);
  const name = member?.displayName ?? user?.displayName ?? t("deletedUser");
  return { isSelf, member, user, name };
};

const useViewerTiles = (): ViewerTile[] => {
  const app = useAppStore();
  const channelId = app.voice.currentChannelId;
  if (!channelId || !app.voice.isJoinedToChannel(channelId)) return [];

  const selfId = app.account?.id ? String(app.account.id) : null;
  const userIds = app.voiceStates
    .getAllByChannel(channelId)
    .map((state) => String(state.userId));
  if (selfId && !userIds.includes(selfId)) userIds.push(selfId);

  const tiles: ViewerTile[] = [];
  for (const userId of userIds) {
    tiles.push({ key: `${userId}:camera`, kind: "camera", userId });
    if (userId !== selfId && app.voice.isUserScreenSharing(userId))
      tiles.push({ key: `${userId}:screen`, kind: "screen", userId });
  }
  return tiles;
};

const useTileStreamURL = ({ kind, userId }: CallViewerTarget) => {
  const app = useAppStore();
  const isSelf = app.account?.id === userId;
  const stream =
    kind === "screen"
      ? app.voice.getScreenStreamForUser(userId)
      : isSelf
        ? app.voice.getLocalCameraStream()
        : app.voice.getCameraStreamForUser(userId);
  return stream?.toURL?.() ?? null;
};

const StripTile = observer(({ tile }: { tile: ViewerTile }) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { watch, joining } = useWatchStream();
  const { isSelf, member, user, name } = useParticipant(tile.userId);
  const streamURL = useTileStreamURL(tile);
  const isScreen = tile.kind === "screen";
  const speaking =
    !isScreen &&
    ((app.voice.isUserSpeaking(tile.userId) &&
      !(isSelf && app.voice.effectiveSelfMute)) ||
      app.voice.isUserPlayingSound(tile.userId));

  const focusTile = () => {
    if (!isScreen) {
      openCameraViewer(tile.userId);
      return;
    }
    if (app.voice.isWatchingScreenShare(tile.userId))
      openStreamViewer(tile.userId);
    else void watch(tile.userId);
  };

  return (
    <Pressable
      disabled={joining}
      onPress={focusTile}
      accessibilityRole="button"
      accessibilityLabel={
        isScreen ? `${name}, ${t("voice.controls.live")}` : name
      }
      style={styles.stripTile}
    >
      {streamURL ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <RTCView
            streamURL={streamURL}
            style={StyleSheet.absoluteFill}
            objectFit={isScreen ? "contain" : "cover"}
            mirror={!isScreen && isSelf && !app.voice.isBackCamera}
            zOrder={1}
          />
        </View>
      ) : isScreen ? (
        <DesktopIcon size={24} color={VIEWER_TEXT_COLOR} weight="fill" />
      ) : (
        <UserAvatar
          user={user ?? undefined}
          member={member}
          size={STRIP_AVATAR_SIZE}
        />
      )}
      <View style={styles.stripLabel} pointerEvents="none">
        <Typography
          level="label-xs"
          truncate="single"
          style={styles.stripLabelText}
        >
          {name}
        </Typography>
        {isScreen ? (
          <SolidPaper variant="solid" color="success" style={styles.liveBadge}>
            <Typography level="label-xs" style={styles.liveText}>
              {t("voice.controls.live")}
            </Typography>
          </SolidPaper>
        ) : null}
      </View>
      {speaking ? (
        <View
          pointerEvents="none"
          style={[styles.speakingRing, { borderColor: theme.colors.success }]}
        />
      ) : null}
    </Pressable>
  );
});

const FocusedContent = observer(({ target }: { target: CallViewerTarget }) => {
  const app = useAppStore();
  const { isSelf, member, user } = useParticipant(target.userId);
  const streamURL = useTileStreamURL(target);

  if (streamURL)
    return (
      <RTCView
        streamURL={streamURL}
        style={styles.fill}
        objectFit="contain"
        mirror={target.kind === "camera" && isSelf && !app.voice.isBackCamera}
        zOrder={0}
      />
    );

  if (target.kind === "screen") return null;

  return (
    <View style={styles.avatarCenter}>
      <UserAvatar
        user={user ?? undefined}
        member={member}
        size={FOCUSED_AVATAR_SIZE}
      />
    </View>
  );
});

const CallViewer = observer(({ target }: { target: CallViewerTarget }) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [rotated, setRotated] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const tiles = useViewerTiles();

  const { userId, kind } = target;
  const isScreen = kind === "screen";
  const { name } = useParticipant(userId);
  const hasStreamAudio =
    isScreen && app.voice.availableScreenAudioShares.has(userId);
  const streamMuted = app.voice.isScreenStreamMuted(userId);
  const streamVolume = app.voice.getScreenStreamVolume(userId);
  const stripTiles = tiles.filter(
    (tile) => tile.kind !== kind || tile.userId !== userId,
  );

  const toggleControlsGesture = useMemo(
    () =>
      Gesture.Tap()
        .runOnJS(true)
        .onEnd((_event, success) => {
          if (success) setControlsVisible((visible) => !visible);
        }),
    [],
  );

  const stopWatching = () => {
    closeCallViewer();
    app.voice.stopWatchingScreenShare(userId);
  };

  const frameStyle = rotated
    ? {
        width: windowHeight,
        height: windowWidth,
        transform: [{ rotate: "90deg" }],
      }
    : { width: windowWidth, height: windowHeight };

  const sideInsets = rotated
    ? { left: insets.top, right: insets.bottom }
    : { left: 0, right: 0 };
  const topBarInsets = { ...sideInsets, top: rotated ? 0 : insets.top };
  const bottomAreaInsets = {
    ...sideInsets,
    paddingBottom: rotated ? 0 : insets.bottom,
  };
  const showStrip = controlsVisible && stripTiles.length > 0;
  const showVolume = controlsVisible && hasStreamAudio;

  const body = (
    <>
      <StatusBar hidden={rotated} barStyle="light-content" />
      <GestureHandlerRootView style={styles.root}>
        <View style={frameStyle}>
          <View style={styles.fill} pointerEvents="none">
            <FocusedContent target={target} />
          </View>
          <GestureDetector gesture={toggleControlsGesture}>
            <View
              style={StyleSheet.absoluteFill}
              accessible
              accessibilityRole="button"
              accessibilityLabel={
                isScreen ? `${name}, ${t("voice.controls.live")}` : name
              }
              onAccessibilityTap={() =>
                setControlsVisible((visible) => !visible)
              }
            />
          </GestureDetector>
          {controlsVisible ? (
            <View style={[styles.topBar, topBarInsets]}>
              <IconButton
                variant="plain"
                accessibilityLabel={tCommon("close")}
                hitSlop={8}
                onPress={closeCallViewer}
              >
                <XIcon size={22} color={VIEWER_TEXT_COLOR} weight="bold" />
              </IconButton>
              <Typography
                level="title-sm"
                truncate="single"
                style={styles.name}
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
              <View style={styles.spacer} />
              <IconButton
                variant="plain"
                accessibilityLabel={t("dm.rotate90")}
                accessibilityState={{ selected: rotated }}
                hitSlop={8}
                onPress={() => setRotated((current) => !current)}
              >
                <DeviceRotateIcon
                  size={22}
                  color={VIEWER_TEXT_COLOR}
                  weight="bold"
                />
              </IconButton>
              {isScreen ? (
                <IconButton
                  variant="plain"
                  accessibilityLabel={t("voice.stopWatching")}
                  hitSlop={8}
                  onPress={stopWatching}
                >
                  <EyeSlashIcon
                    size={22}
                    color={VIEWER_TEXT_COLOR}
                    weight="fill"
                  />
                </IconButton>
              ) : null}
            </View>
          ) : null}
          {showStrip || showVolume ? (
            <View style={[styles.bottomArea, bottomAreaInsets]}>
              {showStrip ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.strip}
                >
                  {stripTiles.map((tile) => (
                    <StripTile key={tile.key} tile={tile} />
                  ))}
                </ScrollView>
              ) : null}
              {showVolume ? (
                <View style={styles.volumeRow}>
                  <IconButton
                    variant="plain"
                    accessibilityLabel={t("voice.controls.muteStream")}
                    accessibilityState={{ selected: streamMuted }}
                    hitSlop={8}
                    onPress={() => app.voice.toggleScreenStreamMuted(userId)}
                  >
                    {streamMuted ? (
                      <SpeakerSlashIcon
                        size={22}
                        color={VIEWER_TEXT_COLOR}
                        weight="fill"
                      />
                    ) : (
                      <SpeakerHighIcon
                        size={22}
                        color={VIEWER_TEXT_COLOR}
                        weight="fill"
                      />
                    )}
                  </IconButton>
                  <View
                    style={[styles.slider, streamMuted ? styles.dimmed : null]}
                  >
                    <Slider
                      min={MIN_VOLUME}
                      max={MAX_VOLUME}
                      value={streamVolume}
                      disabled={streamMuted}
                      accessibilityLabel={t("voice.controls.streamVolume")}
                      onChange={(value) =>
                        app.voice.setScreenStreamVolume(
                          userId,
                          Array.isArray(value)
                            ? (value[0] ?? MIN_VOLUME)
                            : value,
                        )
                      }
                    />
                  </View>
                  <Typography level="body-sm" style={styles.volumeText}>
                    {streamVolume}%
                  </Typography>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </GestureHandlerRootView>
    </>
  );

  if (Platform.OS === "ios")
    return <View style={StyleSheet.absoluteFill}>{body}</View>;

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={closeCallViewer}
    >
      {body}
    </Modal>
  );
});

const FloatingPlayer = observer(({ target }: { target: CallViewerTarget }) => {
  const app = useAppStore();
  const { name } = useParticipant(target.userId);
  const streamURL = useTileStreamURL(target);
  const hidden =
    isCallPlayerHidden() ||
    target.userId === app.account?.id ||
    isCallPageOpen(app.voice.currentChannelId);

  if (hidden || !streamURL) return null;

  return <CallPlayer target={target} streamURL={streamURL} name={name} />;
});

export const StreamViewerHost = observer(() => {
  const app = useAppStore();
  const focus = getCallFocusTarget();
  const viewerTarget = getCallViewerTarget();
  const tiles = useViewerTiles();
  const available = focus
    ? focus.kind === "screen"
      ? app.voice.isWatchingScreenShare(focus.userId)
      : tiles.some(
          (tile) => tile.kind === "camera" && tile.userId === focus.userId,
        )
    : false;

  useEffect(() => {
    if (focus && !available) clearCallFocus();
  }, [focus, available]);

  if (!focus || !available) return null;

  if (viewerTarget) return <CallViewer target={viewerTarget} />;

  return <FloatingPlayer target={focus} />;
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  fill: {
    flex: 1,
  },
  avatarCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  bottomArea: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  strip: {
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 4,
  },
  stripTile: {
    width: STRIP_TILE_WIDTH,
    height: STRIP_TILE_HEIGHT,
    borderRadius: 8,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  stripLabel: {
    position: "absolute",
    left: 4,
    bottom: 4,
    maxWidth: STRIP_TILE_WIDTH - 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  stripLabelText: {
    color: VIEWER_TEXT_COLOR,
    flexShrink: 1,
  },
  speakingRing: {
    ...StyleSheet.absoluteFill,
    borderRadius: 8,
    borderWidth: SPEAKING_RING_WIDTH,
  },
  volumeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  name: {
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
  spacer: {
    flex: 1,
  },
  slider: {
    flex: 1,
  },
  dimmed: {
    opacity: 0.45,
  },
  volumeText: {
    color: VIEWER_TEXT_COLOR,
    minWidth: 44,
    textAlign: "right",
  },
});
