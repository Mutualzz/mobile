import { useEventListener } from "expo";
import { Image } from "expo-image";
import { useVideoPlayer, type VideoThumbnail } from "expo-video";
import { useState } from "react";
import { StyleSheet } from "react-native";

interface Props {
  uri: string;
}

export function VideoFrameThumb({ uri }: Props) {
  const [thumbnail, setThumbnail] = useState<VideoThumbnail | null>(null);
  const player = useVideoPlayer(uri, (instance) => {
    instance.muted = true;
  });

  useEventListener(player, "statusChange", ({ status }) => {
    if (status !== "readyToPlay" || thumbnail) return;
    player
      .generateThumbnailsAsync(0)
      .then(([frame]) => {
        if (frame) setThumbnail(frame);
      })
      .catch(() => {});
  });

  if (!thumbnail) return null;

  return <Image source={thumbnail} style={styles.frame} contentFit="cover" />;
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    height: "100%",
  },
});
