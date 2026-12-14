import type { Space } from "@stores/objects/Space";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { View } from "react-native";
import { useBannerAspectRatio } from "./useBannerAspectRatio";

interface Props {
  space: Space;
}

export const SpaceBanner = observer(({ space }: Props) => {
  const bannerUrl = space.bannerUrl;
  const { aspectRatio, onBannerLoad } = useBannerAspectRatio(bannerUrl);
  if (!bannerUrl) return null;

  return (
    <View
      style={{
        width: "100%",
        aspectRatio,
        overflow: "hidden",
        backgroundColor: space.bannerColor ?? undefined,
      }}
    >
      <Image
        source={{ uri: bannerUrl }}
        style={{ width: "100%", height: "100%" }}
        contentFit="cover"
        cachePolicy="memory-disk"
        onLoad={onBannerLoad}
      />
    </View>
  );
});
