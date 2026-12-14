import type { ImageLoadEventData } from "expo-image";
import { useState } from "react";
import {
  clampBannerAspectRatio,
  COLOR_BANNER_ASPECT_RATIO,
  DEFAULT_BANNER_ASPECT_RATIO,
} from "./spaceBanner";

export const useBannerAspectRatio = (bannerUrl: string | null) => {
  const [loadedBanner, setLoadedBanner] = useState<{
    url: string;
    aspectRatio: number;
  } | null>(null);

  const aspectRatio = !bannerUrl
    ? COLOR_BANNER_ASPECT_RATIO
    : loadedBanner?.url === bannerUrl
      ? loadedBanner.aspectRatio
      : DEFAULT_BANNER_ASPECT_RATIO;

  const onBannerLoad = (event: ImageLoadEventData) => {
    if (!bannerUrl) return;
    const loadedRatio = clampBannerAspectRatio(
      event.source.width,
      event.source.height,
    );
    if (loadedRatio)
      setLoadedBanner({ url: bannerUrl, aspectRatio: loadedRatio });
  };

  return { aspectRatio, onBannerLoad };
};
