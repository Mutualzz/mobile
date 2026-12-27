import {
  DMCallParticipantTile,
  DMCallRingingTile,
} from "@components/DMChannel/DMCallTiles";
import { DMChannelIcon } from "@components/DMChannel/DMChannelIcon";
import { SheetPage } from "@components/Sheet/SheetPage";
import { ScreenShareTile } from "@components/Voice/ScreenShareTile";
import { useCallPage } from "@components/Voice/streamViewerState";
import { VoiceOutputButton } from "@components/Voice/VoiceOutputButton";
import { VoiceSheetControls } from "@components/Voice/VoiceSheetControls";
import { CallStage, type StageTile } from "@components/Voice/CallStage";
import { VoiceHeaderClose } from "@components/Voice/VoiceSheetPage";
import { useElapsedClock } from "@hooks/useElapsedClock";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { useSharedValue } from "react-native-reanimated";

export const DM_CALL_SHEET_KEY = "dm-call";

export function dmCallTitle(channel: Channel, fallback: string): string {
  if (!channel.isGroupDM) return channel.dmRecipient?.displayName ?? fallback;
  return (
    channel.name ??
    channel.dmRecipients.map((user) => user.displayName).join(", ")
  );
}

export const DMCallSheetPage = observer(
  ({ channelId }: { channelId: Snowflake }) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { t } = useTranslation("chat");
    const drawerProgress = useSharedValue(0);
    const { voice } = app;
    const channel = app.channels.get(channelId);
    const call = app.calls.getCall(channelId);
    const outgoing = app.calls.isOutgoing(channelId);
    const inThisCall =
      voice.currentChannelId === String(channelId) &&
      voice.connectionStatus !== "idle";
    const callOpen = !!channel && !!call && call.status !== "ended";
    const selfId = app.account?.id ? String(app.account.id) : null;
    const selfState = selfId ? app.voiceStates.get(selfId) : undefined;
    const elapsed = useElapsedClock(
      inThisCall &&
        selfState?.channelId &&
        String(selfState.channelId) === String(channelId) &&
        !selfState.disconnectedAt
        ? selfState.joinedAt
        : null,
    );
    useCallPage(String(channelId), callOpen && inThisCall);

    useEffect(() => {
      if (!callOpen || (!inThisCall && !outgoing)) void page.close();
    }, [callOpen, inThisCall, outgoing, page]);

    if (!channel || !call || !callOpen) return null;

    const voiceStates = Array.from(channel.voiceStates.values());
    const voiceUserIds = new Set(
      voiceStates.map((state) => String(state.userId)),
    );
    const ringingTargets = call.ringing
      .map(String)
      .filter((userId) => userId !== selfId && !voiceUserIds.has(userId));
    const pendingSelf =
      outgoing && selfId && !voiceUserIds.has(selfId) ? selfId : null;
    const sharingUserIds = inThisCall
      ? voiceStates
          .map((state) => String(state.userId))
          .filter(
            (userId) => userId !== selfId && voice.isUserScreenSharing(userId),
          )
      : [];
    const nameFor = (userId: string) =>
      (userId === selfId ? app.account?.displayName : undefined) ??
      app.users.get(userId)?.displayName ??
      t("deletedUser");

    const participantTile = (userId: string): StageTile => ({
      key: userId,
      render: (height: number) => (
        <DMCallParticipantTile
          userId={userId}
          displayName={nameFor(userId)}
          height={height}
        />
      ),
    });
    const tiles: StageTile[] = [
      ...(pendingSelf ? [participantTile(pendingSelf)] : []),
      ...voiceStates.map((state) => participantTile(String(state.userId))),
      ...sharingUserIds.map((userId) => ({
        key: `screen:${userId}`,
        render: () => (
          <ScreenShareTile userId={userId} name={nameFor(userId)} />
        ),
      })),
      ...ringingTargets.map((userId) => ({
        key: `ringing:${userId}`,
        render: (height: number) => (
          <DMCallRingingTile
            userId={userId}
            displayName={nameFor(userId)}
            height={height}
          />
        ),
      })),
    ];

    const statusText =
      voice.connectionStatus === "connecting"
        ? t("voice.connection.connecting")
        : outgoing && voiceStates.length <= 1
          ? t("call.calling")
          : elapsed;

    return (
      <SheetPage
        scrollable={false}
        footer={
          <VoiceSheetControls
            drawerProgress={drawerProgress}
            onHangUp={() => void app.calls.hangUp(channelId)}
          />
        }
      >
        <Box flex={1} gap={3} px={4} pt={1}>
          {statusText ? (
            <Typography
              level="label-sm"
              textColor="secondary"
              accessibilityLiveRegion="polite"
              style={styles.status}
            >
              {statusText}
            </Typography>
          ) : null}
          <CallStage tiles={tiles} drawerProgress={drawerProgress} />
        </Box>
      </SheetPage>
    );
  },
);

export function useDMCallSheet() {
  const { open, openWhenIdle } = useSheet();
  const app = useAppStore();
  const { t } = useTranslation("chat");

  const build = useCallback(
    (channelId: Snowflake) => {
      const channel = app.channels.get(channelId);
      if (!channel || channel.spaceId) return null;
      return {
        node: <DMCallSheetPage channelId={channelId} />,
        options: {
          key: DM_CALL_SHEET_KEY,
          presentation: "cover" as const,
          header: "entity" as const,
          size: "full" as const,
          entity: {
            avatar: <DMChannelIcon channel={channel} size={32} />,
            name: dmCallTitle(channel, t("deletedUser")),
          },
          headerLeft: <VoiceHeaderClose />,
          headerRight: <VoiceOutputButton />,
        },
      };
    },
    [app.channels, t],
  );

  const openNow = useCallback(
    (channelId: Snowflake) => {
      const sheet = build(channelId);
      if (sheet) open(sheet.node, sheet.options);
    },
    [build, open],
  );

  const openSoon = useCallback(
    (channelId: Snowflake) => {
      const sheet = build(channelId);
      if (sheet) openWhenIdle(sheet.node, sheet.options);
    },
    [build, openWhenIdle],
  );

  return { open: openNow, openWhenIdle: openSoon };
}

const styles = StyleSheet.create({
  status: {
    textAlign: "center",
  },
});
