import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { setRemoteTrackVolume } from "@stores/voice/audioTrackVolume";
import { readAudioLevelFromStats } from "@stores/voice/webrtcBridge";
import {
  activateVoiceAudioSession,
  deactivateVoiceAudioSession,
} from "@utils/voiceAudioSession";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import {
  mediaDevices,
  RTCPeerConnection,
  type MediaStream,
  type MediaStreamTrack,
  type RTCIceCandidate,
} from "react-native-webrtc";

const LEVEL_DECAY = 0.9;
const LEVEL_TICK_MS = 50;

interface LoopbackEvents {
  addEventListener(
    type: "icecandidate",
    listener: (event: { candidate: RTCIceCandidate | null }) => void,
  ): void;
  addEventListener(
    type: "track",
    listener: (event: { track: MediaStreamTrack | null }) => void,
  ): void;
}

function events(connection: RTCPeerConnection) {
  return connection as unknown as LoopbackEvents;
}

function stopStream(stream: MediaStream) {
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      return;
    }
  });
}

async function openMicrophone(
  noiseSuppression: boolean,
  deviceId: string | null,
): Promise<MediaStream> {
  const audioBase: Record<string, unknown> = {
    echoCancellation: true,
    noiseSuppression,
    autoGainControl: true,
  };
  const attempts = deviceId
    ? [{ ...audioBase, deviceId }, audioBase]
    : [audioBase];

  let lastError: unknown = null;
  for (const audio of attempts) {
    try {
      return await mediaDevices.getUserMedia({ audio, video: false });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

async function connectLoopback(
  track: MediaStreamTrack,
  stream: MediaStream,
  onRemoteTrack: (remoteTrack: MediaStreamTrack) => void,
) {
  const sendingConnection = new RTCPeerConnection();
  const receivingConnection = new RTCPeerConnection();

  events(sendingConnection).addEventListener("icecandidate", (event) => {
    if (event.candidate) {
      void receivingConnection.addIceCandidate(event.candidate);
    }
  });
  events(receivingConnection).addEventListener("icecandidate", (event) => {
    if (event.candidate) {
      void sendingConnection.addIceCandidate(event.candidate);
    }
  });
  events(receivingConnection).addEventListener("track", (event) => {
    if (event.track) onRemoteTrack(event.track);
  });

  const sender = sendingConnection.addTrack(track, stream);

  const offer = await sendingConnection.createOffer({});
  await sendingConnection.setLocalDescription(offer);
  await receivingConnection.setRemoteDescription(offer);
  const answer = await receivingConnection.createAnswer();
  await receivingConnection.setLocalDescription(answer);
  await sendingConnection.setRemoteDescription(answer);

  return {
    readStats: () => sender.getStats() as Promise<RTCStatsReport>,
    close: () => {
      sendingConnection.close();
      receivingConnection.close();
    },
  };
}

export const VoiceMicTest = observer(() => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const app = useAppStore();
  const voice = app.voice;
  const [testing, setTesting] = useState(false);
  const [level, setLevel] = useState(0);
  const cleanupRef = useRef<(() => void) | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const testingRef = useRef(false);
  const runIdRef = useRef(0);
  const remoteTrackRef = useRef<MediaStreamTrack | null>(null);
  const smoothedLevelRef = useRef(0);

  const stop = () => {
    runIdRef.current++;
    if (tickRef.current != null) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    cleanupRef.current?.();
    cleanupRef.current = null;
    remoteTrackRef.current = null;
    testingRef.current = false;
    smoothedLevelRef.current = 0;
    setLevel(0);
    setTesting(false);
    voice.endMicTestIsolation();
  };

  useEffect(() => () => stop(), []);

  useEffect(() => {
    if (!testingRef.current) return;
    void start();
  }, [voice.currentInputDeviceId, voice.noiseSuppression]);

  useEffect(() => {
    if (!remoteTrackRef.current) return;
    setRemoteTrackVolume(remoteTrackRef.current, voice.microphoneVolume, false);
  }, [voice.microphoneVolume]);

  const start = async () => {
    stop();
    const runId = runIdRef.current;
    const isStale = () => runIdRef.current !== runId;
    testingRef.current = true;
    setTesting(true);
    voice.beginMicTestIsolation();

    const ownsAudioSession = !voice.isConnected;
    if (ownsAudioSession) await activateVoiceAudioSession();

    const releaseAudioSession = () => {
      if (ownsAudioSession && !voice.isConnected) {
        void deactivateVoiceAudioSession();
      }
    };

    let stream: MediaStream | null = null;
    let loopback: Awaited<ReturnType<typeof connectLoopback>> | null = null;

    const release = () => {
      loopback?.close();
      if (stream) stopStream(stream);
      releaseAudioSession();
    };

    try {
      stream = await openMicrophone(
        voice.noiseSuppression,
        voice.currentInputDeviceId,
      );
      const [track] = stream.getAudioTracks();
      if (isStale() || !track) {
        release();
        if (!isStale()) stop();
        return;
      }

      loopback = await connectLoopback(track, stream, (remoteTrack) => {
        if (isStale()) return;
        remoteTrackRef.current = remoteTrack;
        setRemoteTrackVolume(remoteTrack, voice.microphoneVolume, false);
      });

      if (isStale()) {
        release();
        return;
      }

      const readStats = loopback.readStats;
      tickRef.current = setInterval(() => {
        void readStats()
          .then((report) => {
            if (isStale()) return;
            const targetLevel = Math.min(
              1,
              (readAudioLevelFromStats(report) ?? 0) * 4,
            );
            const previousLevel = smoothedLevelRef.current;
            smoothedLevelRef.current =
              targetLevel > previousLevel
                ? targetLevel
                : previousLevel * LEVEL_DECAY + targetLevel * (1 - LEVEL_DECAY);
            setLevel(smoothedLevelRef.current);
          })
          .catch(() => undefined);
      }, LEVEL_TICK_MS);

      cleanupRef.current = release;
    } catch {
      release();
      if (isStale()) return;
      stop();
    }
  };

  return (
    <Box style={styles.container}>
      <Typography level="body-sm" textColor="muted">
        {t("voice.micTest")}
      </Typography>
      <Box style={styles.row}>
        <Button
          variant="soft"
          color="neutral"
          onPress={() => {
            if (testing) stop();
            else void start();
          }}
          style={styles.button}
        >
          {testing ? t("voice.micTestStop") : t("voice.micTestStart")}
        </Button>
        <View
          style={[
            styles.track,
            {
              backgroundColor: formatColor(theme.typography.colors.muted, {
                alpha: 20,
                format: "hexa",
              }),
            },
          ]}
        >
          <View
            style={[
              styles.fill,
              {
                width: `${(testing ? level : 0) * 100}%`,
                backgroundColor:
                  level > 0.65 ? theme.colors.warning : theme.colors.success,
              },
            ]}
          />
        </View>
      </Box>
      <Typography level="body-xs" textColor="muted">
        {testing ? t("voice.micTestListeningHint") : t("voice.micTestHint")}
      </Typography>
    </Box>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  button: {
    minWidth: 88,
    flexShrink: 0,
  },
  track: {
    flex: 1,
    minWidth: 0,
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
});
