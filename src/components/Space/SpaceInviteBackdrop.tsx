import { Image } from "expo-image";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

interface Props {
  backgroundUrl: string | null;
  children: ReactNode;
}

export const SpaceInviteBackdrop = ({ backgroundUrl, children }: Props) => (
  <View style={{ flex: 1, overflow: "hidden" }}>
    {backgroundUrl ? (
      <>
        <Image
          source={{ uri: backgroundUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(0, 0, 0, 0.45)" },
          ]}
        />
      </>
    ) : null}
    {children}
  </View>
);
