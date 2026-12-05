import { ChatPanelsGestureBlocker } from "@contexts/ChatPanels.context";
import { useVideoPlayer, VideoView } from "expo-video";
import { StyleSheet, View } from "react-native";

interface Props {
  uri: string;
}

export function MessageVideoPlayer({ uri }: Props) {
  const player = useVideoPlayer(uri);

  return (
    <ChatPanelsGestureBlocker>
      <View collapsable={false} style={styles.video}>
        <VideoView
          player={player}
          style={styles.video}
          contentFit="contain"
          nativeControls
          allowsPictureInPicture={false}
        />
      </View>
    </ChatPanelsGestureBlocker>
  );
}

const styles = StyleSheet.create({
  video: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
});
