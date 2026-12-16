import { CallRingingAvatar } from "@components/Call/CallRingingAvatar";
import { useDMCallSheet } from "@components/DMChannel/DMCallSheetPage";
import {
  clearDMCallSheetRequest,
  getRequestedDMCallSheet,
  requestDMCallSheet,
} from "@components/DMChannel/dmCallSheetRequest";
import { IconButton } from "@components/IconButton";
import { UserAvatar } from "@components/User/UserAvatar";
import { useElapsedClock } from "@hooks/useElapsedClock";
import { useAppStore } from "@hooks/useStores";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import { Box, Button, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useIsFocused } from "expo-router";
import { observer } from "mobx-react-lite";
import {
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PhoneIcon,
  PhoneSlashIcon,
} from "phosphor-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet } from "react-native";

const BAR_BUTTON_SIZE = 40;
const STACK_AVATAR_SIZE = 28;
const MAX_STACK_AVATARS = 3;

interface Props {
  channel: Channel;
}

const AvatarStack = observer(({ userIds }: { userIds: string[] }) => {
  const app = useAppStore();
  const { theme } = useTheme();

  return (
    <Box style={styles.stack}>
      {userIds.slice(0, MAX_STACK_AVATARS).map((userId, index) => (
        <Box
          key={userId}
          style={[
            styles.stackAvatar,
            {
              marginLeft: index === 0 ? 0 : -STACK_AVATAR_SIZE / 3,
              borderColor: dynamicElevation(theme.colors.surface, 2),
            },
          ]}
        >
          <UserAvatar
            user={app.users.get(userId) ?? null}
            size={STACK_AVATAR_SIZE}
          />
        </Box>
      ))}
    </Box>
  );
});

export const DMCallView = observer(({ channel }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const dmCallSheet = useDMCallSheet();
  const screenFocused = useIsFocused();
  const { voice } = app;
  const channelId = String(channel.id);

  const call = app.calls.getCall(channel.id);
  const ringingForMe = app.calls.isRingingForMe(channel.id);
  const outgoing = app.calls.isOutgoing(channel.id);
  const inThisCall =
    voice.currentChannelId === channelId && voice.connectionStatus !== "idle";
  const engaged = inThisCall || outgoing;
  const callOpen = !!call && call.status !== "ended";
  const selfId = app.account?.id ? String(app.account.id) : null;
  const selfState = selfId ? app.voiceStates.get(selfId) : undefined;
  const elapsed = useElapsedClock(
    callOpen &&
      inThisCall &&
      selfState?.channelId &&
      String(selfState.channelId) === channelId &&
      !selfState.disconnectedAt
      ? selfState.joinedAt
      : null,
  );
  const requested = getRequestedDMCallSheet() === channelId;

  useEffect(() => {
    if (!requested || !engaged || !screenFocused) return;
    clearDMCallSheetRequest();
    dmCallSheet.openWhenIdle(channel.id);
  }, [channel.id, dmCallSheet, engaged, requested, screenFocused]);

  if (!call || !callOpen) return null;

  const barStyle = [
    styles.bar,
    {
      backgroundColor: dynamicElevation(theme.colors.surface, 2),
      borderBottomColor: formatColor(theme.colors.neutral, {
        alpha: 22,
        format: "hexa",
      }),
    },
  ];
  const voiceUserIds = Array.from(channel.voiceStates.values()).map((state) =>
    String(state.userId),
  );

  if (ringingForMe) {
    const caller =
      app.users.get(String(call.initiatorId)) ?? channel.dmRecipient ?? null;
    const callerName =
      caller?.displayName ??
      (channel.isGroupDM ? channel.name : null) ??
      t("deletedUser");
    return (
      <Box px={4} py={2.5} gap={3} style={barStyle}>
        <CallRingingAvatar user={caller} size={40} pulsing dimmed={false} />
        <Box style={styles.text}>
          <Typography level="body-sm" weight={700} numberOfLines={1}>
            {callerName}
          </Typography>
          <Typography level="label-xs" textColor="secondary">
            {t("call.incoming")}
          </Typography>
        </Box>
        <IconButton
          variant="solid"
          color="danger"
          padding={9}
          accessibilityLabel={t("call.decline")}
          onPress={() => void app.calls.decline(channel.id)}
          style={styles.roundButton}
        >
          <PhoneSlashIcon size={20} weight="fill" />
        </IconButton>
        <IconButton
          variant="solid"
          color="success"
          padding={9}
          accessibilityLabel={t("call.accept")}
          onPress={() => {
            requestDMCallSheet(channelId);
            void app.calls.accept(channel.id);
          }}
          style={styles.roundButton}
        >
          <PhoneIcon size={20} weight="fill" />
        </IconButton>
      </Box>
    );
  }

  if (!engaged) {
    if (voiceUserIds.length === 0) return null;
    return (
      <Box px={4} py={2.5} gap={3} style={barStyle}>
        <AvatarStack userIds={voiceUserIds} />
        <Box style={styles.text}>
          <Typography level="body-sm" weight={700} numberOfLines={1}>
            {t("call.active")}
          </Typography>
        </Box>
        <Button
          color="success"
          size="sm"
          startDecorator={<PhoneIcon size={16} weight="fill" />}
          onPress={() => {
            requestDMCallSheet(channelId);
            void voice.join({ spaceId: null, channelId });
          }}
        >
          {t("call.join")}
        </Button>
      </Box>
    );
  }

  const statusText =
    voice.connectionStatus === "connecting"
      ? t("voice.connection.connecting")
      : outgoing && voiceUserIds.length <= 1
        ? t("call.calling")
        : (elapsed ?? "");
  const selfMute = voice.effectiveSelfMute;
  const stackIds = voiceUserIds.length
    ? voiceUserIds
    : [...(selfId ? [selfId] : []), ...call.ringing.map(String)];

  return (
    <Box px={4} py={2} gap={3} style={barStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("call.inCall")}
        accessibilityHint={statusText}
        onPress={() => dmCallSheet.open(channel.id)}
        style={({ pressed }) => [
          styles.openArea,
          { opacity: pressed ? 0.6 : 1 },
        ]}
      >
        <Box gap={3} style={styles.openRow}>
          <AvatarStack userIds={stackIds} />
          <Box style={styles.text}>
            <Typography
              level="body-sm"
              weight={700}
              numberOfLines={1}
              style={{ color: theme.colors.success }}
            >
              {t("call.inCall")}
            </Typography>
            {statusText ? (
              <Typography
                level="label-xs"
                textColor="secondary"
                style={styles.clock}
              >
                {statusText}
              </Typography>
            ) : null}
          </Box>
        </Box>
      </Pressable>
      <IconButton
        variant={selfMute ? "solid" : "soft"}
        color={selfMute ? "danger" : "neutral"}
        padding={9}
        accessibilityLabel={
          selfMute ? t("voice.controls.unmute") : t("voice.controls.mute")
        }
        accessibilityState={{ selected: selfMute }}
        onPress={() => voice.setMute(!voice.selfMute)}
        style={styles.roundButton}
      >
        {selfMute ? (
          <MicrophoneSlashIcon size={20} weight="fill" />
        ) : (
          <MicrophoneIcon size={20} weight="fill" />
        )}
      </IconButton>
      <IconButton
        variant="solid"
        color="danger"
        padding={9}
        accessibilityLabel={t("voice.connection.disconnect")}
        onPress={() => void app.calls.hangUp(channel.id)}
        style={styles.roundButton}
      >
        <PhoneIcon size={20} weight="fill" style={styles.hangup} />
      </IconButton>
    </Box>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  openArea: {
    flex: 1,
    minWidth: 0,
  },
  openRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  clock: {
    fontVariant: ["tabular-nums"],
  },
  stack: {
    flexDirection: "row",
    alignItems: "center",
  },
  stackAvatar: {
    borderWidth: 2,
    borderRadius: 999,
  },
  roundButton: {
    width: BAR_BUTTON_SIZE,
    height: BAR_BUTTON_SIZE,
    borderRadius: BAR_BUTTON_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  hangup: {
    transform: [{ rotate: "135deg" }],
  },
});
