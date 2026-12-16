import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Box, Slider, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

const MIN_VOLUME = 0;
const MAX_VOLUME = 200;

interface UserVoiceControlsSectionProps {
  userId: Snowflake;
}

export const UserVoiceControlsSection = observer(
  ({ userId }: UserVoiceControlsSectionProps) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const muted = app.voice.isUserVoiceMuted(userId);
    const volume = app.voice.getUserVoiceVolume(userId);

    return (
      <SheetSection>
        <SheetRow
          label={t("voice.controls.muteUser")}
          switchValue={muted}
          onPress={() => app.voice.toggleUserVoiceMuted(userId)}
        />
        <SheetRow
          label={t("voice.controls.muteSoundboard")}
          switchValue={app.voice.isUserSoundboardMuted(userId)}
          onPress={() => app.voice.toggleUserSoundboardMuted(userId)}
        />
        <Box style={styles.sliderRow}>
          <Box style={[styles.sliderLabel, muted ? styles.disabled : null]}>
            <Typography level="body-md">
              {t("voice.controls.userVolume")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {volume}%
            </Typography>
          </Box>
          <Slider
            min={MIN_VOLUME}
            max={MAX_VOLUME}
            value={volume}
            disabled={muted}
            accessibilityLabel={t("voice.controls.userVolume")}
            onChange={(value) =>
              app.voice.setUserVoiceVolume(
                userId,
                Array.isArray(value) ? (value[0] ?? MIN_VOLUME) : value,
              )
            }
          />
        </Box>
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
