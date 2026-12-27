import { IconButton } from "@components/IconButton";
import { useSpaceModeratedPage } from "@components/Voice/SpaceModeratedPage";
import { VoiceControlsDrawer } from "@components/Voice/VoiceControlsDrawer";
import { useSoundboardPage } from "@components/Voice/SoundboardPage";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import {
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PhoneIcon,
  VideoCameraIcon,
  VideoCameraSlashIcon,
  MonitorArrowUpIcon,
  SmileyIcon,
} from "phosphor-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

const CONTROL_SIZE = 52;
const CONTROL_ICON_SIZE = 22;
const HOLD_IDLE_ALPHA = 13;

interface ControlProps {
  label: string;
  tone?: "danger" | "success";
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
  children: ReactNode;
}

export const VoiceControl = ({
  label,
  tone,
  selected,
  disabled,
  onPress,
  children,
}: ControlProps) => (
  <IconButton
    variant={tone ? "solid" : "soft"}
    color={tone ?? "neutral"}
    padding={12}
    accessibilityLabel={label}
    accessibilityState={
      selected === undefined && disabled === undefined
        ? undefined
        : { selected, disabled }
    }
    disabled={disabled}
    onPress={onPress}
    style={styles.control}
  >
    {children}
  </IconButton>
);

export const VoiceSheetControls = observer(
  ({
    drawerProgress,
    onHangUp,
  }: {
    drawerProgress: SharedValue<number>;
    onHangUp?: () => void;
  }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const openSpaceModerated = useSpaceModeratedPage();
    const openSoundboard = useSoundboardPage();
    const voice = app.voice;
    const voiceStatus = voice.connectionStatus;
    const selfMute = voice.effectiveSelfMute;
    const selfDeaf = voice.effectiveSelfDeaf;
    const cameraEnabled = voice.cameraEnabled;
    const pushToTalkActive = voice.pushToTalkActive;
    const canUsePushToTalk =
      voice.isPushToTalkMode && voiceStatus === "connected" && !selfMute;
    const holdForeground = pushToTalkActive
      ? theme.colors.common.white
      : theme.typography.colors.primary;

    return (
      <View style={styles.wrapper}>
        {canUsePushToTalk ? (
          <Pressable
            onPressIn={() => voice.setPushToTalkPressed(true)}
            onPressOut={() => voice.setPushToTalkPressed(false)}
            onTouchCancel={() => voice.setPushToTalkPressed(false)}
            accessibilityRole="button"
            accessibilityLabel={t("voice.controls.holdToTalkA11y")}
            accessibilityState={{ selected: pushToTalkActive }}
            style={[
              styles.holdToTalk,
              {
                backgroundColor: pushToTalkActive
                  ? theme.colors.success
                  : formatColor(theme.colors.primary, {
                      alpha: HOLD_IDLE_ALPHA,
                      format: "hexa",
                    }),
              },
            ]}
          >
            <MicrophoneIcon size={18} weight="fill" color={holdForeground} />
            <Typography
              level="body-sm"
              weight={600}
              style={{ color: holdForeground }}
            >
              {pushToTalkActive
                ? t("voice.controls.talking")
                : t("voice.controls.holdToTalk")}
            </Typography>
          </Pressable>
        ) : null}
        <VoiceControlsDrawer progress={drawerProgress}>
          <VoiceControl
            label={
              voice.spaceMute
                ? t("voice.controls.spaceMuted")
                : selfMute
                  ? t("voice.controls.unmute")
                  : t("voice.controls.mute")
            }
            tone={selfMute ? "danger" : undefined}
            selected={selfMute}
            onPress={() => {
              if (voice.spaceMute) {
                openSpaceModerated("muted");
                return;
              }
              voice.setMute(!voice.selfMute);
            }}
          >
            {selfMute ? (
              <MicrophoneSlashIcon size={CONTROL_ICON_SIZE} weight="fill" />
            ) : (
              <MicrophoneIcon size={CONTROL_ICON_SIZE} weight="fill" />
            )}
          </VoiceControl>
          <VoiceControl
            label={
              cameraEnabled
                ? t("voice.controls.disableCamera")
                : t("voice.controls.enableCamera")
            }
            tone={cameraEnabled ? "success" : undefined}
            selected={cameraEnabled}
            onPress={() => void voice.toggleCamera()}
          >
            {cameraEnabled ? (
              <VideoCameraIcon size={CONTROL_ICON_SIZE} weight="fill" />
            ) : (
              <VideoCameraSlashIcon size={CONTROL_ICON_SIZE} weight="fill" />
            )}
          </VoiceControl>
          {voiceStatus === "connected" && voice.canShareScreen ? (
            <VoiceControl
              label={
                voice.screenShareStarting
                  ? t("voice.startingScreenShare")
                  : voice.screenLive
                    ? t("voice.controls.stopSharing")
                    : t("voice.controls.shareScreen")
              }
              tone={voice.isSharingScreen ? "success" : undefined}
              selected={voice.isSharingScreen}
              onPress={() => voice.toggleScreenShare()}
            >
              <MonitorArrowUpIcon size={CONTROL_ICON_SIZE} weight="fill" />
            </VoiceControl>
          ) : null}
          {voiceStatus === "connected" ? (
            <VoiceControl
              label={t("voice.soundboard.title")}
              disabled={selfDeaf}
              onPress={openSoundboard}
            >
              <SmileyIcon size={CONTROL_ICON_SIZE} weight="fill" />
            </VoiceControl>
          ) : null}
          <VoiceControl
            label={t("voice.connection.disconnect")}
            tone="danger"
            onPress={() => {
              if (onHangUp) onHangUp();
              else void voice.leave();
            }}
          >
            <PhoneIcon
              size={CONTROL_ICON_SIZE}
              weight="fill"
              style={styles.hangup}
            />
          </VoiceControl>
        </VoiceControlsDrawer>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  wrapper: {
    gap: 10,
  },
  control: {
    width: CONTROL_SIZE,
    flexShrink: 1,
    aspectRatio: 1,
    borderRadius: CONTROL_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  holdToTalk: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 999,
  },
  hangup: {
    transform: [{ rotate: "135deg" }],
  },
});
