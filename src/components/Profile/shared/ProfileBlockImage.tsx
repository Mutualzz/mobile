import type { ProfileImageCrop } from "@mutualzz/types";
import {
  Image as ExpoImage,
  type ImageContentFit,
  type ImageContentPosition,
} from "expo-image";
import { useState } from "react";
import {
  View,
  type ImageResizeMode,
  type ImageStyle,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";

interface Props {
  uri: string;
  assetHash?: string | null;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  contentPosition?: ImageContentPosition;
}

export interface ProfileImageFocus {
  focusX: number;
  focusY: number;
  zoom: number;
}

const DEFAULT_FOCUS = 50;

export const getProfileImageFocus = (block: {
  focusX?: number;
  focusY?: number;
  zoom?: number;
}): ProfileImageFocus => ({
  focusX: block.focusX ?? DEFAULT_FOCUS,
  focusY: block.focusY ?? DEFAULT_FOCUS,
  zoom: block.zoom ?? 1,
});

export const isProfileImageFocusAdjusted = (focus: ProfileImageFocus) =>
  focus.focusX !== DEFAULT_FOCUS ||
  focus.focusY !== DEFAULT_FOCUS ||
  focus.zoom !== 1;

interface CroppedProps extends Props {
  crop?: ProfileImageCrop | null;
  focus?: ProfileImageFocus | null;
  containerStyle?: StyleProp<ViewStyle>;
}

function toContentFit(resizeMode: ImageResizeMode): ImageContentFit {
  switch (resizeMode) {
    case "contain":
      return "contain";
    case "stretch":
      return "fill";
    case "center":
      return "none";
    default:
      return "cover";
  }
}

export function ProfileBlockImage({
  uri,
  style,
  resizeMode = "cover",
  contentPosition,
}: Props) {
  return (
    <ExpoImage
      source={{ uri }}
      style={style}
      contentFit={toContentFit(resizeMode)}
      contentPosition={contentPosition}
      cachePolicy="memory-disk"
      recyclingKey={uri}
    />
  );
}

export function ProfileBlockCroppedImage({
  uri,
  assetHash,
  crop,
  focus,
  style,
  containerStyle,
  resizeMode = "cover",
}: CroppedProps) {
  const [layout, setLayout] = useState<{
    width: number;
    height: number;
  } | null>(null);

  if (!crop || resizeMode === "contain") {
    const focusPosition =
      focus && resizeMode === "cover"
        ? `${focus.focusX}% ${focus.focusY}%`
        : null;
    return (
      <View style={[{ overflow: "hidden" }, containerStyle, style]}>
        <ProfileBlockImage
          uri={uri}
          assetHash={assetHash}
          style={[
            { width: "100%", height: "100%" },
            focus && focusPosition && focus.zoom > 1
              ? {
                  transformOrigin: focusPosition,
                  transform: [{ scale: focus.zoom }],
                }
              : null,
          ]}
          resizeMode={resizeMode}
          contentPosition={
            focus && focusPosition
              ? { left: `${focus.focusX}%`, top: `${focus.focusY}%` }
              : undefined
          }
        />
      </View>
    );
  }

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setLayout((current) =>
        current?.width === width && current.height === height
          ? current
          : { width, height },
      );
    }
  };

  const croppedStyle = layout
    ? {
        position: "absolute" as const,
        width: layout.width / crop.width,
        height: layout.height / crop.height,
        left: -(layout.width * crop.x) / crop.width,
        top: -(layout.height * crop.y) / crop.height,
      }
    : {
        position: "absolute" as const,
        width: "100%" as const,
        height: "100%" as const,
      };

  return (
    <View
      style={[{ overflow: "hidden" }, containerStyle, style]}
      onLayout={onLayout}
    >
      <ProfileBlockImage
        uri={uri}
        assetHash={assetHash}
        style={croppedStyle}
        resizeMode="stretch"
      />
    </View>
  );
}
