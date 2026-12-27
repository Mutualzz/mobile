import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import type { ColorLike } from "@mutualzz/ui-core";
import { Paper as SolidPaper, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import type { VoiceState } from "@stores/objects/VoiceState";
import { observer } from "mobx-react-lite";
import { CubeIcon, MicrophoneSlashIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { RTCView } from "react-native-webrtc";
import { openCameraViewer } from "./streamViewerState";
import { CameraFlipButton } from "./CameraFlipButton";
import {
  resolveNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";

const MIN_AVATAR_SIZE = 32;
const MAX_AVATAR_SIZE = 160;
const AVATAR_STEP = 16;
const AVATAR_HEIGHT_RATIO = 0.36;
const STATUS_ICON_SIZE = 14;
const SPEAKING_RING_WIDTH = 3;
const CONNECTING_OPACITY = 0.55;

function avatarSizeFor(tileHeight: number) {
  const steps = Math.round((tileHeight * AVATAR_HEIGHT_RATIO) / AVATAR_STEP);
  return Math.min(
    MAX_AVATAR_SIZE,
    Math.max(MIN_AVATAR_SIZE, steps * AVATAR_STEP),
  );
}

interface VoiceCallTileProps {
  space: Space;
  state: VoiceState;
  height: number;
  onPress?: () => void;
}

export const VoiceCallTile = observer(
  ({ space, state, height, onPress }: VoiceCallTileProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const { userId } = state;
    const isSelf = app.account?.id === userId;
    const member = space.members.get(userId);
    const user =
      member?.user ?? app.users.get(userId) ?? (isSelf ? app.account : null);
    const name = member?.displayName ?? user?.displayName ?? t("deletedUser");
    const cameraStream = isSelf
      ? app.voice.getLocalCameraStream()
      : app.voice.getCameraStreamForUser(userId);
    const streamURL = cameraStream?.toURL?.() ?? null;
    const speaking =
      (app.voice.isUserSpeaking(userId) &&
        !(isSelf && app.voice.effectiveSelfMute)) ||
      app.voice.isUserPlayingSound(userId);
    const connecting = isSelf && app.voice.connectionStatus === "connecting";
    const muted = isSelf
      ? app.voice.effectiveSelfMute
      : state.spaceMute || state.selfMute;
    const deafened = isSelf
      ? app.voice.effectiveSelfDeaf
      : state.spaceDeaf || state.selfDeaf;
    const live = !!state.selfStream && !app.voice.isUserScreenSharing(userId);
    const neutralIcon = theme.typography.colors.primary;
    const openViewer = streamURL ? () => openCameraViewer(userId) : undefined;
    const handlePress = openViewer ?? onPress;

    const spokenStatus = [
      name,
      muted
        ? t(
            state.spaceMute
              ? "voice.controls.spaceMuted"
              : "voice.controls.muted",
          )
        : null,
      deafened
        ? t(
            state.spaceDeaf
              ? "voice.controls.spaceDeafened"
              : "voice.controls.deafened",
          )
        : null,
      live ? t("voice.controls.live") : null,
    ]
      .filter(Boolean)
      .join(", ");

    return (
      <Pressable
        disabled={!handlePress}
        onPress={handlePress}
        onLongPress={openViewer ? onPress : undefined}
        accessibilityRole={handlePress ? "button" : undefined}
        accessibilityLabel={spokenStatus}
        style={styles.fill}
      >
        <SolidPaper
          variant="solid"
          color={(user?.accentColor || "neutral") as ColorLike}
          style={styles.tile}
        >
          {streamURL ? (
            <RTCView
              streamURL={streamURL}
              style={StyleSheet.absoluteFill}
              objectFit="cover"
              mirror={isSelf && !app.voice.isBackCamera}
              zOrder={0}
            />
          ) : (
            <UserAvatar
              user={user ?? undefined}
              member={member}
              size={avatarSizeFor(height)}
              style={{ opacity: connecting ? CONNECTING_OPACITY : 1 }}
            />
          )}
          <Paper
            variant="elevation"
            elevation={app.settings?.preferEmbossed ? 5 : 1}
            style={styles.nameChip}
          >
            {muted ? (
              <MicrophoneSlashIcon
                size={STATUS_ICON_SIZE}
                weight="fill"
                color={state.spaceMute ? theme.colors.danger : neutralIcon}
              />
            ) : null}
            {deafened ? (
              <HeadphonesOffIcon
                size={STATUS_ICON_SIZE}
                weight="fill"
                color={state.spaceDeaf ? theme.colors.danger : neutralIcon}
              />
            ) : null}
            {state.client === "minecraft" ? (
              <CubeIcon
                size={STATUS_ICON_SIZE}
                weight="fill"
                color={neutralIcon}
              />
            ) : null}
            <UserDisplayName
              userId={userId}
              nameStyle={resolveNameStyle(member, user)}
              level="label-sm"
              truncate="single"
              style={styles.name}
            >
              {name}
            </UserDisplayName>
            {live ? (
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
          </Paper>
          {isSelf && streamURL ? <CameraFlipButton /> : null}
          {speaking ? (
            <View
              pointerEvents="none"
              style={[
                styles.speakingRing,
                { borderColor: theme.colors.success },
              ]}
            />
          ) : null}
        </SolidPaper>
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  tile: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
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
  speakingRing: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    borderWidth: SPEAKING_RING_WIDTH,
  },
});
