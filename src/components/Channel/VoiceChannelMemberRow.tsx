import { HeadphonesOffIcon } from "@components/icons/HeadphonesOffIcon";
import { Paper } from "@components/Paper";
import {
  nameClipStyles,
  resolveNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useUserActions } from "@hooks/useUserActions";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import type { VoiceState } from "@stores/objects/VoiceState";
import { observer } from "mobx-react-lite";
import {
  CubeIcon,
  MicrophoneSlashIcon,
  VideoCameraIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet } from "react-native";

const STATUS_ICON_SIZE = 14;
const SUBTLE_NAME_COLOR = "#99aab5";

interface Props {
  space: Space;
  state: VoiceState;
}

export const VoiceChannelMemberRow = observer(({ space, state }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const openProfile = useOpenUserProfile();
  const { open: openUserActions } = useUserActions();

  const member = space.members.get(state.userId);
  const user = member?.user ?? state.user;
  if (!member && !user) return null;

  const nameClip = nameClipStyles(theme.typography.levels["label-sm"].fontSize);

  const isSelf = state.userId === app.account?.id;
  const hasLocalVideo = isSelf
    ? !!app.voice.getLocalCameraStream()
    : !!app.voice.getCameraStreamForUser(state.userId);
  const videoOn = state.selfVideo || hasLocalVideo;
  const screenOn =
    state.selfStream || app.voice.isUserScreenSharing(state.userId);

  const isStale = !!state.disconnectedAt;
  const isOtherClient =
    isSelf && state.sessionId !== app.voice.currentSessionId;
  const isSubtle = isStale || isOtherClient;

  const roleColor = member?.highestRole?.color;
  const nameColor = isSubtle
    ? SUBTLE_NAME_COLOR
    : roleColor
      ? String(roleColor)
      : SUBTLE_NAME_COLOR;

  const speaking =
    (app.voice.isUserSpeaking(state.userId) &&
      !(isSelf && app.voice.effectiveSelfMute)) ||
    app.voice.isUserPlayingSound(state.userId);

  const displayName =
    member?.displayName ?? user?.displayName ?? t("deletedUser");
  const neutralColor = String(theme.typography.colors.primary);
  const dangerColor = String(theme.colors.danger);

  const statusLabels = [
    state.client === "minecraft" && t("voice.controls.connectedViaMinecraft"),
    screenOn && t("voice.controls.live"),
    videoOn && t("voice.controls.video"),
    state.spaceMute
      ? t("voice.controls.spaceMuted")
      : state.selfMute && t("voice.controls.muted"),
  ].filter(Boolean);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[displayName, ...statusLabels].join(", ")}
      disabled={!user}
      onPress={() => user && openProfile(user, member)}
      onLongPress={() => user && openUserActions({ user, space, member })}
      delayLongPress={350}
    >
      {({ pressed }) => (
        <Paper
          variant={pressed ? "soft" : "plain"}
          elevation={0}
          style={[styles.row, { opacity: isSubtle ? 0.55 : 1 }]}
        >
          <Box style={styles.identity}>
            <UserAvatar
              user={user}
              member={member}
              size={24}
              speaking={speaking}
            />
            <Typography
              level="label-sm"
              truncate="single"
              style={[
                styles.name,
                { color: nameColor },
                nameClip.text,
                nameClip.container,
              ]}
            >
              <UserDisplayName
                userId={user?.id}
                nameStyle={isSubtle ? null : resolveNameStyle(member, user)}
                fallbackColor={nameColor}
              >
                {displayName}
              </UserDisplayName>
            </Typography>
          </Box>
          <Box style={styles.badges}>
            {state.client === "minecraft" ? (
              <CubeIcon
                size={STATUS_ICON_SIZE}
                weight="fill"
                color={neutralColor}
              />
            ) : null}
            {screenOn ? (
              <Paper
                variant="solid"
                color="success"
                elevation={0}
                style={styles.liveBadge}
              >
                <Typography level="label-xs" style={styles.liveText}>
                  {t("voice.controls.live")}
                </Typography>
              </Paper>
            ) : null}
            {videoOn ? (
              <VideoCameraIcon
                size={STATUS_ICON_SIZE}
                weight="fill"
                color={neutralColor}
              />
            ) : null}
            {state.selfMute && !state.spaceMute ? (
              <MicrophoneSlashIcon
                size={STATUS_ICON_SIZE}
                weight="fill"
                color={neutralColor}
              />
            ) : null}
            {state.spaceMute ? (
              <MicrophoneSlashIcon
                size={STATUS_ICON_SIZE}
                weight="fill"
                color={dangerColor}
              />
            ) : null}
            {state.selfDeaf ? (
              <HeadphonesOffIcon size={STATUS_ICON_SIZE} color={neutralColor} />
            ) : null}
            {state.spaceDeaf ? (
              <HeadphonesOffIcon size={STATUS_ICON_SIZE} color={dangerColor} />
            ) : null}
          </Box>
        </Paper>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 32,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    flex: 1,
    minWidth: 0,
  },
  name: {
    flex: 1,
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  liveBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    flexShrink: 0,
  },
  liveText: {
    letterSpacing: 0.5,
  },
});
