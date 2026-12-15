import type { MobileProfileMusicBlock } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { getSpotifyTrackId } from "@mutualzz/validators";
import { SpotifyLogoIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import WebView from "react-native-webview";

const SPOTIFY_GREEN = "#1DB954";

interface Props {
  block: MobileProfileMusicBlock;
  interactive: boolean;
}

export function ProfileSpotifyMusicWidgetView({ block, interactive }: Props) {
  const { t } = useTranslation("settings");
  const trackId = block.spotifyUrl ? getSpotifyTrackId(block.spotifyUrl) : null;

  if (!trackId) return null;

  if (interactive) {
    return (
      <WebView
        source={{ uri: `https://open.spotify.com/embed/track/${trackId}` }}
        style={styles.webview}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction
      />
    );
  }

  return (
    <View style={styles.placeholder}>
      <SpotifyLogoIcon size={28} weight="fill" color={SPOTIFY_GREEN} />
      <Typography level="body-xs" weight="bold" style={styles.centered}>
        {t("profile.music.spotifyPlayer")}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 12,
  },
  centered: {
    textAlign: "center",
  },
});
