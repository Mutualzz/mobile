import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { openStreamViewer } from "@components/Voice/streamViewerState";
import { useWatchStream } from "@components/Voice/useWatchStream";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Box, Slider, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { EyeIcon, EyeSlashIcon, MonitorPlayIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

const MIN_VOLUME = 0;
const MAX_VOLUME = 200;

export const UserStreamControlsSection = observer(
  ({ userId }: { userId: Snowflake }) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const { watch, joining } = useWatchStream();

    if (!app.voice.isUserScreenSharing(userId)) return null;

    const watching = app.voice.isWatchingScreenShare(userId);
    const hasStreamAudio = app.voice.availableScreenAudioShares.has(userId);
    const streamMuted = app.voice.isScreenStreamMuted(userId);
    const streamVolume = app.voice.getScreenStreamVolume(userId);

    if (!watching)
      return (
        <SheetSection>
          <SheetRow
            label={t("voice.watchStream")}
            icon={EyeIcon}
            disabled={joining}
            onPress={() => void watch(userId)}
          />
        </SheetSection>
      );

    return (
      <SheetSection>
        <SheetRow
          label={t("voice.stage.fullScreen")}
          icon={MonitorPlayIcon}
          onPress={() => openStreamViewer(userId)}
        />
        <SheetRow
          label={t("voice.stopWatching")}
          icon={EyeSlashIcon}
          onPress={() => app.voice.stopWatchingScreenShare(userId)}
        />
        {hasStreamAudio ? (
          <>
            <SheetRow
              label={t("voice.controls.muteStream")}
              switchValue={streamMuted}
              onPress={() => app.voice.toggleScreenStreamMuted(userId)}
            />
            <Box style={styles.sliderRow}>
              <Box
                style={[
                  styles.sliderLabel,
                  streamMuted ? styles.disabled : null,
                ]}
              >
                <Typography level="body-md">
                  {t("voice.controls.streamVolume")}
                </Typography>
                <Typography level="body-sm" textColor="muted">
                  {streamVolume}%
                </Typography>
              </Box>
              <Slider
                min={MIN_VOLUME}
                max={MAX_VOLUME}
                value={streamVolume}
                disabled={streamMuted}
                accessibilityLabel={t("voice.controls.streamVolume")}
                onChange={(value) =>
                  app.voice.setScreenStreamVolume(
                    userId,
                    Array.isArray(value) ? (value[0] ?? MIN_VOLUME) : value,
                  )
                }
              />
            </Box>
          </>
        ) : null}
      </SheetSection>
    );
  },
);

const styles = StyleSheet.create({
  sliderRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  sliderLabel: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  disabled: {
    opacity: 0.45,
  },
});
