import {
  CosmeticProfileFrame,
  scaledFrameCardRadius,
} from "@components/Cosmetics/CosmeticFrame";
import { CosmeticProfileEffect } from "@components/Cosmetics/CosmeticProfileEffect";
import type { APICosmeticSpec } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import type { ReactNode } from "react";
import { View } from "react-native";

const THUMBNAIL_UNIT = 14;
const MINI_CARD_WIDTH = 22;
const MINI_CARD_HEIGHT = 28;

interface ThumbnailProps {
  spec: APICosmeticSpec | null;
  width: number;
  height: number;
}

const ThumbnailBox = ({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) => {
  const { theme } = useTheme();
  const primaryText = theme.typography.colors.primary;

  return (
    <View
      style={{
        position: "relative",
        flexShrink: 0,
        width,
        height,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 6,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: formatColor(primaryText, { alpha: 16, format: "hexa" }),
        backgroundColor: formatColor(primaryText, {
          alpha: 6,
          format: "hexa",
        }),
      }}
    >
      {children}
    </View>
  );
};

export const ProfileEffectThumbnail = ({
  spec,
  width,
  height,
}: ThumbnailProps) => (
  <ThumbnailBox width={width} height={height}>
    <CosmeticProfileEffect specOverride={spec} zIndex={0} />
  </ThumbnailBox>
);

export const ProfileFrameThumbnail = ({
  spec,
  width,
  height,
}: ThumbnailProps) => {
  const { theme } = useTheme();

  return (
    <ThumbnailBox width={width} height={height}>
      <CosmeticProfileFrame spec={spec} unit={THUMBNAIL_UNIT}>
        <View
          style={{
            width: MINI_CARD_WIDTH,
            height: MINI_CARD_HEIGHT,
            borderRadius: scaledFrameCardRadius(spec, THUMBNAIL_UNIT),
            backgroundColor: formatColor(theme.typography.colors.primary, {
              alpha: 14,
              format: "hexa",
            }),
          }}
        />
      </CosmeticProfileFrame>
    </ThumbnailBox>
  );
};
