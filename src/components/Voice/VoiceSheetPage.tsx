import { ChannelName } from "@components/Channel/ChannelName";
import { SpaceEventLiveBar } from "@components/SpaceEvents/SpaceEventLiveBar";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { Button } from "@components/Button";
import { ChatHeaderChannelIcon } from "@components/Chat/ChatHeader";
import { SheetPage } from "@components/Sheet/SheetPage";
import { CallStage, type StageTile } from "@components/Voice/CallStage";
import { ScreenShareTile } from "@components/Voice/ScreenShareTile";
import { VoiceCallTile } from "@components/Voice/VoiceCallTile";
import { useCallPage } from "@components/Voice/streamViewerState";
import { useVoiceParticipantPage } from "@components/Voice/VoiceParticipantPage";
import { IconButton } from "@components/IconButton";
import { VoiceOutputButton } from "@components/Voice/VoiceOutputButton";
import { useSpaceInvitePage } from "@components/Space/SpaceInvitePage";
import {
  VoiceControl,
  VoiceSheetControls,
} from "@components/Voice/VoiceSheetControls";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useElapsedClock } from "@hooks/useElapsedClock";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { VoiceState } from "@stores/objects/VoiceState";
import { observer } from "mobx-react-lite";
import {
  CaretDownIcon,
  ChatCircleIcon,
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PhoneIcon,
  UserPlusIcon,
  VideoCameraIcon,
  VideoCameraSlashIcon,
} from "phosphor-react-native";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, useSharedValue } from "react-native-reanimated";

const VOICE_SHEET_KEY = "voice";
const FOOTER_FADE_MS = 220;

export const VoiceSheetPage = observer(
  ({ channelId }: { channelId: Snowflake }) => {
    const app = useAppStore();
    const page = useSheetPage();
    const openVoiceSheet = useVoiceSheet();
    const openParticipant = useVoiceParticipantPage();
    const { t } = useTranslation("chat");
    const drawerProgress = useSharedValue(0);
    const [joinMuted, setJoinMuted] = useState(false);
    const [joinWithCamera, setJoinWithCamera] = useState(false);

    const channel = app.channels.get(channelId);
    const space = channel?.space ?? null;
    const voice = app.voice;
    const members = app.voiceStates.getAllByChannel(channelId);
    const isJoined = voice.isJoinedToChannel(channelId);
    const selfId = app.account?.id;
    const selfState = selfId ? app.voiceStates.get(selfId) : undefined;
    const selfClock = useElapsedClock(
      isJoined &&
        selfState?.channelId === channelId &&
        !selfState.disconnectedAt
        ? selfState.joinedAt
        : null,
    );
    const failed = voice.failedChannelId === channelId;
    const kicked = voice.kickedChannelId === channelId;
    const joinNotice = failed
      ? (voice.connectionError ?? t("voice.connection.failedFallback"))
      : kicked
        ? t("voice.errors.disconnectedByModerator")
        : null;
    useCallPage(channelId, true);
    const currentChannelId = voice.currentChannelId;
    const previousChannelIdRef = useRef(currentChannelId);

    useEffect(() => {
      if (!channel || !space) void page.close();
    }, [channel, page, space]);

    useEffect(() => () => voice.clearKickedNotice(), [voice]);

    useLayoutEffect(() => {
      page.setSize(isJoined ? "full" : "tall");
    }, [isJoined, page]);

    useEffect(() => {
      const previousChannelId = previousChannelIdRef.current;
      previousChannelIdRef.current = currentChannelId;
      if (
        previousChannelId === channelId &&
        currentChannelId &&
        currentChannelId !== channelId &&
        app.channels.get(currentChannelId)?.spaceId === space?.id
      ) {
        openVoiceSheet(currentChannelId);
      }
    }, [app.channels, channelId, currentChannelId, openVoiceSheet, space?.id]);

    if (!channel || !space) return null;

    const openMember = (state: VoiceState) =>
      state.user || space.members.get(state.userId)
        ? () => openParticipant(space, state)
        : undefined;

    const joinWithChoices = async () => {
      await voice.joinChannel(channel.id, space.id);
      if (!voice.isJoinedToChannel(channel.id)) return;
      if (joinMuted) voice.setMute(true);
      if (joinWithCamera && !voice.cameraEnabled) void voice.toggleCamera();
    };

    const sharingMembers = isJoined
      ? members.filter(
          (state) =>
            state.userId !== selfId && voice.isUserScreenSharing(state.userId),
        )
      : [];
    const tiles: StageTile[] = [
      ...members.map((state) => ({
        key: state.userId,
        render: (height: number) => (
          <VoiceCallTile
            space={space}
            state={state}
            height={height}
            onPress={openMember(state)}
          />
        ),
      })),
      ...sharingMembers.map((state) => ({
        key: `screen-${state.userId}`,
        render: () => (
          <ScreenShareTile
            userId={state.userId}
            name={
              space.members.get(state.userId)?.displayName ??
              state.user?.displayName ??
              t("deletedUser")
            }
          />
        ),
      })),
    ];
    const isEmpty = members.length === 0;

    const statusText = isJoined
      ? voice.connectionStatus === "connecting"
        ? t("voice.connection.connecting")
        : selfClock
      : null;

    const footer = isJoined ? (
      <VoiceSheetControls drawerProgress={drawerProgress} />
    ) : (
      <View style={styles.joinFooter}>
        {joinNotice ? (
          <Typography
            level="body-sm"
            color="danger"
            variant="plain"
            accessibilityLiveRegion="polite"
          >
            {joinNotice}
          </Typography>
        ) : null}
        <View style={styles.joinRow}>
          <VoiceControl
            label={
              joinWithCamera
                ? t("voice.controls.disableCamera")
                : t("voice.controls.enableCamera")
            }
            tone={joinWithCamera ? "success" : undefined}
            selected={joinWithCamera}
            onPress={() => setJoinWithCamera((current) => !current)}
          >
            {joinWithCamera ? (
              <VideoCameraIcon size={22} weight="fill" />
            ) : (
              <VideoCameraSlashIcon size={22} weight="fill" />
            )}
          </VoiceControl>
          <VoiceControl
            label={
              joinMuted ? t("voice.controls.unmute") : t("voice.controls.mute")
            }
            tone={joinMuted ? "danger" : undefined}
            selected={joinMuted}
            onPress={() => setJoinMuted((current) => !current)}
          >
            {joinMuted ? (
              <MicrophoneSlashIcon size={22} weight="fill" />
            ) : (
              <MicrophoneIcon size={22} weight="fill" />
            )}
          </VoiceControl>
          <Button
            color="success"
            expand
            startDecorator={<PhoneIcon size={18} weight="fill" />}
            onPress={() => void joinWithChoices()}
            style={styles.joinButton}
          >
            {t("voice.joinVoice")}
          </Button>
        </View>
      </View>
    );

    return (
      <SheetPage
        scrollable={false}
        footer={
          <Animated.View
            key={isJoined ? "controls" : "join"}
            entering={
              app.settings?.reducedMotion
                ? undefined
                : FadeIn.duration(FOOTER_FADE_MS)
            }
          >
            {footer}
          </Animated.View>
        }
      >
        <Box flex={1} gap={3} px={4} pt={1}>
          <SpaceEventLiveBar channel={channel} />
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
          {isEmpty ? (
            <View style={styles.emptyState}>
              <ChannelName
                name={channel.name}
                spaceId={channel.spaceId}
                level="title-lg"
                textStyle={{ fontWeight: "700" }}
              />
              <Typography
                level="body-md"
                textColor="muted"
                style={styles.center}
              >
                {t("voice.noOneInVoice")}
              </Typography>
            </View>
          ) : (
            <CallStage tiles={tiles} drawerProgress={drawerProgress} />
          )}
        </Box>
      </SheetPage>
    );
  },
);

export const VoiceHeaderClose = () => {
  const page = useSheetPage();
  const { t } = useTranslation("common");

  return (
    <IconButton
      padding={11}
      accessibilityLabel={t("close")}
      onPress={() => void page.close()}
    >
      <CaretDownIcon size={22} weight="bold" />
    </IconButton>
  );
};

const VoiceHeaderActions = observer(
  ({ channelId }: { channelId: Snowflake }) => {
    const app = useAppStore();
    const page = useSheetPage();
    const openInvitePage = useSpaceInvitePage();
    const { navigate } = useAppNavigation();
    const { t } = useTranslation("chat");
    const channel = app.channels.get(channelId);
    const space = channel?.space;
    if (!channel || !space) return null;

    const openInvite = () => openInvitePage(space, channel);

    const openChat = async () => {
      await page.close();
      app.setChatPanel("spaces", "chat");
      app.channels.setActive(channel.id);
      app.channels.setMostRecentChannelForSpace(space.id, channel.id);
      navigate(`/spaces/channel/${channel.id}`);
    };

    return (
      <View style={styles.headerActions}>
        <VoiceOutputButton />
        <IconButton
          padding={11}
          accessibilityLabel={t("voice.invite")}
          onPress={openInvite}
        >
          <UserPlusIcon size={22} weight="fill" />
        </IconButton>
        <IconButton
          padding={11}
          accessibilityLabel={t("voice.openChat")}
          onPress={() => void openChat()}
        >
          <ChatCircleIcon size={22} weight="fill" />
        </IconButton>
      </View>
    );
  },
);

export function useVoiceSheet() {
  const app = useAppStore();
  const { open } = useSheet();

  return useCallback(
    (channelId: Snowflake) => {
      const channel = app.channels.get(channelId);
      if (!channel?.spaceId) return;
      open(<VoiceSheetPage channelId={channelId} />, {
        key: VOICE_SHEET_KEY,
        presentation: "cover",
        header: "entity",
        size: app.voice.isJoinedToChannel(channelId) ? "full" : "tall",
        entity: {
          avatar: <ChatHeaderChannelIcon channel={channel} />,
          name: channel.name ?? "",
          nameNode: (
            <MarkdownRenderer
              role="label"
              level="body-lg"
              textColor="primary"
              textStyle={{ fontWeight: "700" }}
              value={channel.name ?? ""}
              spaceId={channel.spaceId}
            />
          ),
          detail: channel.space?.name,
        },
        headerLeft: <VoiceHeaderClose />,
        headerRight: <VoiceHeaderActions channelId={channelId} />,
      });
    },
    [app.channels, app.voice, open],
  );
}

const styles = StyleSheet.create({
  status: {
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  emptyState: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 48,
  },
  joinRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  joinButton: {
    borderRadius: 999,
    minHeight: 52,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  center: {
    textAlign: "center",
  },
  joinFooter: {
    gap: 8,
  },
});
