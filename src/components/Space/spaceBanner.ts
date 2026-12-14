export const DEFAULT_BANNER_ASPECT_RATIO = 16 / 9;
export const COLOR_BANNER_ASPECT_RATIO = 17 / 6;
const WIDEST_BANNER_ASPECT_RATIO = 4;

export const clampBannerAspectRatio = (width: number, height: number) => {
  if (!width || !height) return null;
  return Math.min(
    Math.max(width / height, DEFAULT_BANNER_ASPECT_RATIO),
    WIDEST_BANNER_ASPECT_RATIO,
  );
};
