import { IconButton } from "@components/IconButton";
import { ProfileMusicPlayer } from "@components/Profile/ProfileMusicPlayer";
import type { APIProfileMusic } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import type { UserProfile } from "@stores/objects/UserProfile";
import { MusicNotesIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

interface ButtonProps {
  open: boolean;
  onToggle: () => void;
}

export const ProfileMusicHeaderButton = ({ open, onToggle }: ButtonProps) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();

  return (
    <IconButton
      padding={8}
      variant={open ? "soft" : "plain"}
      color="warning"
      accessibilityLabel={t("profile.music.playerA11y")}
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
    >
      <MusicNotesIcon
        size={20}
        weight={open ? "fill" : "regular"}
        color={String(theme.colors.warning)}
      />
    </IconButton>
  );
};

interface PanelProps {
  open: boolean;
  music: APIProfileMusic;
  profile: UserProfile;
  autoPlay?: boolean;
}

export const ProfileMusicHeaderPanel = ({
  open,
  music,
  profile,
  autoPlay,
}: PanelProps) => {
  const fromItunes = !music.audioHash && music.musicTrack?.source === "itunes";
  if (!open && fromItunes) return null;

  return (
    <View pointerEvents="box-none" style={styles.anchor}>
      <View
        pointerEvents={open ? "auto" : "none"}
        style={[styles.panel, { opacity: open ? 1 : 0 }]}
      >
        <ProfileMusicPlayer
          key={`${music.url}-${music.audioHash ?? ""}-${music.musicTrack?.id ?? ""}`}
          music={music}
          profile={profile}
          autoPlay={autoPlay && !fromItunes}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  anchor: {
    position: "relative",
    zIndex: 20,
    height: 0,
  },
  panel: {
    position: "absolute",
    top: 8,
    left: 12,
    right: 12,
  },
});
