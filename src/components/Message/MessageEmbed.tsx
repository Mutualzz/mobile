import {
  MESSAGE_LONG_PRESS_DELAY,
  useMessageLongPress,
} from "@contexts/MessageLongPress.context";
import { Paper } from "@components/Paper";
import { PostEmbedPreview } from "@components/Feed/PostEmbedPreview";
import { ChatPanelsGestureBlocker } from "@contexts/ChatPanels.context";
import { useAppStore } from "@hooks/useStores";
import type { APIMessageEmbed } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useScaledSquareSize } from "@utils/accessibilityLayout";
import { openExternalLink } from "@utils/openExternalLink";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import WebView from "react-native-webview";
import { MessageEmbedSpoiler } from "./MessageEmbedSpoiler";
import { MessageGifEmbed } from "./MessageGifEmbed";

const CARD_WIDTH = 432;

const hostnameOf = (url?: string | null) => {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

function openUrl(app: ReturnType<typeof useAppStore>, url?: string | null) {
  if (!url) return;
  void openExternalLink(app, url);
}

export const MessageEmbed = observer(
  ({ embed, compact }: { embed: APIMessageEmbed; compact?: boolean }) => {
    const { t, i18n } = useTranslation("chat");
    const app = useAppStore();
    const { theme } = useTheme();
    const { width } = useWindowDimensions();
    const maxEmbedWidth = compact
      ? Math.min(width - 120, 280)
      : Math.min(width - 80, 560);
    const spotifyEmbedHeight = useScaledSquareSize(80);
    const youtubeHeight = Math.round(maxEmbedWidth * (9 / 16));
    const onLongPress = useMessageLongPress();

    if (embed.spotify) {
      return (
        <MessageEmbedSpoiler
          spoiler={embed.spoiler}
          width={maxEmbedWidth}
          height={spotifyEmbedHeight}
          borderRadius={8}
        >
          <ChatPanelsGestureBlocker>
            <View
              style={[
                styles.webviewWrap,
                { width: maxEmbedWidth, height: spotifyEmbedHeight },
              ]}
            >
              <WebView
                testID="embed-webview"
                source={{ uri: embed.spotify.embedUrl }}
                style={styles.webview}
                scrollEnabled={false}
                javaScriptEnabled
                domStorageEnabled
                allowsInlineMediaPlayback
                mediaPlaybackRequiresUserAction={false}
              />
            </View>
          </ChatPanelsGestureBlocker>
        </MessageEmbedSpoiler>
      );
    }

    if (embed.youtube) {
      return (
        <MessageEmbedSpoiler
          spoiler={embed.spoiler}
          width={maxEmbedWidth}
          height={youtubeHeight}
          borderRadius={8}
        >
          <ChatPanelsGestureBlocker>
            <View
              style={[
                styles.webviewWrap,
                styles.youtubeWrap,
                { width: maxEmbedWidth, height: youtubeHeight },
              ]}
            >
              <WebView
                testID="embed-webview"
                source={{ uri: embed.youtube.embedUrl }}
                style={styles.webview}
                javaScriptEnabled
                domStorageEnabled
                allowsFullscreenVideo
              />
            </View>
          </ChatPanelsGestureBlocker>
        </MessageEmbedSpoiler>
      );
    }

    if (
      embed.apple &&
      (embed.apple.type === "song" ||
        embed.apple.type === "playlist" ||
        embed.apple.type === "album")
    ) {
      const appleHeight = embed.apple.type === "song" ? 175 : 450;
      const appleUrl =
        theme.type === "dark"
          ? `${embed.apple.embedUrl}?theme=dark`
          : embed.apple.embedUrl;

      return (
        <MessageEmbedSpoiler
          spoiler={embed.spoiler}
          width={maxEmbedWidth}
          height={appleHeight}
          borderRadius={10}
        >
          <ChatPanelsGestureBlocker>
            <View
              style={[
                styles.webviewWrap,
                styles.appleWrap,
                { width: maxEmbedWidth, height: appleHeight },
              ]}
            >
              <WebView
                testID="embed-webview"
                source={{ uri: appleUrl }}
                style={styles.webview}
                scrollEnabled={false}
                javaScriptEnabled
                domStorageEnabled
                allowsInlineMediaPlayback
              />
            </View>
          </ChatPanelsGestureBlocker>
        </MessageEmbedSpoiler>
      );
    }

    if (embed.type === "post" && embed.post) {
      return <PostEmbedPreview post={embed.post} />;
    }

    const gifAutoplay = app.settings?.gifAutoplay ?? true;

    if (embed.type === "gifv") {
      const mediaUrl =
        (Platform.OS === "android" && embed.mediaSmall) ||
        embed.media ||
        embed.image ||
        embed.url ||
        "";
      const gifUrl = embed.url ?? "";
      const isFavorited =
        app.settings?.favoriteGifs?.some((f) => f.startsWith(gifUrl)) ?? false;

      const handleToggleFavorite = () => {
        if (!gifUrl) return;
        const preview = embed.image ?? embed.media ?? "";
        const entry = preview ? `${gifUrl}|${preview}` : gifUrl;
        app.settings?.toggleFavoriteGif(entry);
      };

      if (mediaUrl) {
        return (
          <MessageEmbedSpoiler spoiler={embed.spoiler}>
            <MessageGifEmbed
              mediaUrl={mediaUrl}
              imageUrl={embed.image}
              pageUrl={embed.url}
              original={embed.original}
              isFavorited={isFavorited}
              onToggleFavorite={handleToggleFavorite}
              compact={compact}
              autoplay={gifAutoplay}
            />
          </MessageEmbedSpoiler>
        );
      }
    }

    const accentColor = embed.color ?? String(theme.colors.primary);
    const siteName = embed.author?.name || hostnameOf(embed.url);
    const siteUrl = embed.author?.url ?? embed.url;
    const footerText = [
      embed.footer?.text,
      embed.timestamp
        ? new Date(embed.timestamp).toLocaleString(i18n.language)
        : null,
    ]
      .filter(Boolean)
      .join(" • ");

    if (
      !siteName &&
      !embed.title &&
      !embed.description &&
      !embed.image &&
      !footerText
    )
      return null;

    return (
      <MessageEmbedSpoiler spoiler={embed.spoiler}>
        <Paper
          style={[
            styles.card,
            {
              width: compact ? "100%" : Math.min(maxEmbedWidth, CARD_WIDTH),
              maxWidth: "100%",
              borderLeftColor: accentColor,
            },
          ]}
        >
          {siteName ? (
            <Box style={styles.siteRow}>
              {embed.author?.iconUrl ? (
                <Image
                  source={{ uri: embed.author.iconUrl }}
                  style={styles.siteIcon}
                />
              ) : null}
              <Typography
                level="body-xs"
                textColor="secondary"
                truncate="single"
                onPress={siteUrl ? () => openUrl(app, siteUrl) : undefined}
                onLongPress={onLongPress}
                style={styles.siteName}
              >
                {siteName}
              </Typography>
            </Box>
          ) : null}
          {embed.title ? (
            <Typography
              weight="bold"
              textColor={embed.url ? theme.colors.info : "primary"}
              onPress={embed.url ? () => openUrl(app, embed.url) : undefined}
              onLongPress={onLongPress}
            >
              {embed.title}
            </Typography>
          ) : null}
          {embed.description ? (
            <Typography level="body-sm" textColor="secondary" numberOfLines={4}>
              {embed.description}
            </Typography>
          ) : null}
          {embed.image && !embed.media ? (
            <Pressable
              onPress={() => openUrl(app, embed.url)}
              onLongPress={onLongPress}
              delayLongPress={MESSAGE_LONG_PRESS_DELAY}
              style={styles.imagePressable}
            >
              <Image
                source={{ uri: embed.image }}
                accessibilityLabel={embed.title ?? t("a11y.embedImage")}
                style={styles.image}
                resizeMode="cover"
              />
            </Pressable>
          ) : null}
          {footerText ? (
            <Box style={styles.footerRow}>
              {embed.footer?.iconUrl ? (
                <Image
                  source={{ uri: embed.footer.iconUrl }}
                  style={styles.footerIcon}
                />
              ) : null}
              <Typography
                level="body-xs"
                textColor="muted"
                style={styles.footerText}
              >
                {footerText}
              </Typography>
            </Box>
          ) : null}
        </Paper>
      </MessageEmbedSpoiler>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    flexDirection: "column",
    borderRadius: 6,
    padding: 8,
    gap: 4,
    borderLeftWidth: 4,
  },

  siteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
  },

  siteIcon: {
    width: 16,
    height: 16,
    borderRadius: 4,
    flexShrink: 0,
  },

  siteName: {
    flexShrink: 1,
  },

  imagePressable: {
    borderRadius: 4,
    overflow: "hidden",
    marginTop: 4,
  },

  image: {
    width: "100%",
    height: 200,
  },

  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  footerIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    flexShrink: 0,
  },

  footerText: {
    flexShrink: 1,
  },

  appleWrap: {
    borderRadius: 10,
  },

  webviewWrap: {
    borderRadius: 8,
    overflow: "hidden",
  },

  youtubeWrap: {},

  webview: {
    flex: 1,
  },
});
