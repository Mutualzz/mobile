import { CallRingingAvatar } from "@components/Call/CallRingingAvatar";
import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { UserAvatar } from "@components/User/UserAvatar";
import { CameraFlipButton } from "@components/Voice/CameraFlipButton";
import { openCameraViewer } from "@components/Voice/streamViewerState";
import { useAppStore } from "@hooks/useStores";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import {
  Box,
  Paper as SolidPaper,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { MicrophoneSlashIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import { RTCView } from "react-native-webrtc";

const MIN_AVATAR_SIZE = 48;
const MAX_AVATAR_SIZE = 128;

function tileAvatarSize(tileHeight: number) {
  return Math.min(
    MAX_AVATAR_SIZE,
    Math.max(MIN_AVATAR_SIZE, Math.round(tileHeight * 0.36)),
  );
}

const tileBadgeStyle = {
  width: 26,
  height: 26,
  borderRadius: 999,
  alignItems: "center",
  justifyContent: "center",
} as const;

export const DMCallParticipantTile = observer(
  ({
    userId,
    displayName,
    width,
    height,
  }: {
    userId: string;
    displayName: string;
    width: number;
    height: number;
  }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const isSelf = app.account?.id === userId;
    const cameraStream = isSelf
      ? app.voice.getLocalCameraStream()
      : app.voice.getCameraStreamForUser(userId);
    const streamURL = cameraStream?.toURL?.() ?? null;
    const speaking =
      (app.voice.isUserSpeaking(userId) &&
        !(isSelf && app.voice.effectiveSelfMute)) ||
      app.voice.isUserPlayingSound(userId);
    const voiceState = isSelf ? undefined : app.voiceStates.get(userId);
    const spaceMuted = !!voiceState?.spaceMute;
    const spaceDeafened = !!voiceState?.spaceDeaf;
    const muted = isSelf
      ? app.voice.effectiveSelfMute
      : spaceMuted || !!voiceState?.selfMute;
    const deafened = isSelf
      ? app.voice.effectiveSelfDeaf
      : spaceDeafened || !!voiceState?.selfDeaf;
    const live =
      !!voiceState?.selfStream && !app.voice.isUserScreenSharing(userId);

    return (
      <Pressable
        disabled={!streamURL}
        onPress={() => openCameraViewer(userId)}
        accessibilityRole={streamURL ? "button" : undefined}
        accessibilityLabel={displayName}
        style={{
          width,
          height,
          borderRadius: 16,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: dynamicElevation(theme.colors.surface, 3),
          borderWidth: speaking ? 3 : 0,
          borderColor: speaking ? theme.colors.success : "transparent",
        }}
      >
        {streamURL ? (
          <RTCView
            streamURL={streamURL}
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
            }}
            objectFit="cover"
            mirror={isSelf && !app.voice.isBackCamera}
            zOrder={0}
          />
        ) : (
          <UserAvatar
            user={app.users.get(userId) ?? null}
            size={tileAvatarSize(height)}
          />
        )}
        {isSelf && streamURL ? <CameraFlipButton /> : null}
        {live ? (
          <SolidPaper
            variant="solid"
            color="success"
            style={{
              position: "absolute",
              top: 10,
              left: 10,
              paddingHorizontal: 6,
              paddingVertical: 1,
              borderRadius: 4,
              zIndex: 2,
            }}
          >
            <Typography level="label-xs" style={{ letterSpacing: 0.5 }}>
              {t("voice.controls.live")}
            </Typography>
          </SolidPaper>
        ) : null}
        {muted || deafened ? (
          <Box
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              flexDirection: "row",
              gap: 4,
              zIndex: 2,
            }}
          >
            {muted ? (
              <Box
                accessibilityLabel={t(
                  spaceMuted
                    ? "voice.controls.spaceMuted"
                    : "voice.controls.muted",
                )}
                style={[
                  tileBadgeStyle,
                  {
                    backgroundColor: formatColor(
                      spaceMuted
                        ? theme.colors.danger
                        : theme.colors.background,
                      { alpha: spaceMuted ? 92 : 75, format: "hexa" },
                    ),
                  },
                ]}
              >
                <MicrophoneSlashIcon
                  size={14}
                  weight="fill"
                  color={spaceMuted ? "#fff" : theme.typography.colors.primary}
                />
              </Box>
            ) : null}
            {deafened ? (
              <Box
                accessibilityLabel={t(
                  spaceDeafened
                    ? "voice.controls.spaceDeafened"
                    : "voice.controls.deafened",
                )}
                style={[
                  tileBadgeStyle,
                  {
                    backgroundColor: formatColor(
                      spaceDeafened
                        ? theme.colors.danger
                        : theme.colors.background,
                      { alpha: spaceDeafened ? 92 : 75, format: "hexa" },
                    ),
                  },
                ]}
              >
                <HeadphonesOffIcon
                  size={14}
                  color={
                    spaceDeafened
                      ? "#fff"
                      : String(theme.typography.colors.primary)
                  }
                />
              </Box>
            ) : null}
          </Box>
        ) : null}
        <Box
          style={{
            position: "absolute",
            left: 10,
            right: 10,
            bottom: 10,
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 4,
            backgroundColor: formatColor(theme.colors.background, {
              alpha: 65,
              format: "hexa",
            }),
          }}
        >
          <Typography level="label-xs" textColor="primary" truncate="single">
            {displayName}
          </Typography>
        </Box>
      </Pressable>
    );
  },
);

export const DMCallRingingTile = observer(
  ({
    userId,
    displayName,
    width,
    height,
  }: {
    userId: string;
    displayName: string;
    width: number;
    height: number;
  }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const user = app.users.get(userId) ?? null;

    return (
      <Box
        style={{
          width,
          height,
          borderRadius: 16,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          backgroundColor: dynamicElevation(theme.colors.surface, 3),
        }}
      >
        <Box
          style={{
            flex: 1,
            width: "100%",
            alignItems: "center",
            justifyContent: "center",
            paddingBottom: 40,
          }}
        >
          <CallRingingAvatar
            user={user}
            size={tileAvatarSize(height)}
            pulsing
            dimmed
          />
        </Box>
        <Box
          style={{
            position: "absolute",
            left: 10,
            right: 10,
            bottom: 10,
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 4,
            zIndex: 2,
            backgroundColor: formatColor(theme.colors.background, {
              alpha: 65,
              format: "hexa",
            }),
          }}
        >
          <Typography level="label-xs" textColor="primary" truncate="single">
            {displayName}
          </Typography>
          <Typography level="label-xs" textColor="secondary">
            {t("call.calling")}
          </Typography>
        </Box>
      </Box>
    );
  },
);
