import { getIframeEmbedUrl } from "@components/Profile/widgets/blocks/profileEmbed.utils";
import type { MobileProfileEmbedBlock } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { PlayCircleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import WebView from "react-native-webview";

interface Props {
  block: MobileProfileEmbedBlock;
  interactive: boolean;
}

export function ProfileEmbedWidgetView({ block, interactive }: Props) {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const embedUrl = getIframeEmbedUrl(block.kind, block.url);
  const kindLabel = t(`profile.embed.kinds.${block.kind}`);

  if (embedUrl && interactive) {
    return (
      <WebView
        source={{ uri: embedUrl }}
        style={styles.webview}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction
      />
    );
  }

  return (
    <View style={styles.placeholder}>
      <PlayCircleIcon
        size={28}
        weight={embedUrl ? "fill" : "regular"}
        color={String(theme.typography.colors.primary)}
        style={embedUrl ? undefined : styles.faded}
      />
      <Typography
        level="body-xs"
        textColor={embedUrl ? undefined : "muted"}
        weight={embedUrl ? "bold" : undefined}
        style={styles.centered}
      >
        {embedUrl
          ? kindLabel
          : t("profile.embed.placeholder", { kind: kindLabel })}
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
  faded: {
    opacity: 0.5,
  },
  centered: {
    textAlign: "center",
  },
});
