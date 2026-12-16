import {
  isProfileImageFocusAdjusted,
  ProfileBlockCroppedImage,
  type ProfileImageFocus,
} from "@components/Profile/shared/ProfileBlockImage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { PROFILE_IMAGE_MAX_ZOOM } from "@mutualzz/types";
import { Box, Slider, Typography } from "@mutualzz/ui-native";
import { ArrowCounterClockwiseIcon } from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { FieldBody } from "./widgetEditFields";

interface Props {
  uri: string;
  assetHash: string | null;
  focus: ProfileImageFocus;
  aspectRatio: number;
  onChange: (patch: {
    focusX?: number;
    focusY?: number;
    zoom?: number;
  }) => void;
}

interface PanStart {
  originFocusX: number;
  originFocusY: number;
  overflowX: number;
  overflowY: number;
}

const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

export const ImageFocusField = ({
  uri,
  assetHash,
  focus,
  aspectRatio,
  onChange,
}: Props) => {
  const { t } = useTranslation("settings");
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [mediaSize, setMediaSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const panStart = useRef<PanStart | null>(null);

  useEffect(() => {
    let canceled = false;
    setMediaSize(null);
    Image.getSize(
      uri,
      (width, height) => {
        if (!canceled && width > 0 && height > 0)
          setMediaSize({ width, height });
      },
      () => undefined,
    );
    return () => {
      canceled = true;
    };
  }, [uri]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setFrame((current) =>
      current.width === width && current.height === height
        ? current
        : { width, height },
    );
  };

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart(() => {
      if (!mediaSize || frame.width <= 0 || frame.height <= 0) return;
      const coverScale = Math.max(
        frame.width / mediaSize.width,
        frame.height / mediaSize.height,
      );
      panStart.current = {
        originFocusX: focus.focusX,
        originFocusY: focus.focusY,
        overflowX: mediaSize.width * coverScale * focus.zoom - frame.width,
        overflowY: mediaSize.height * coverScale * focus.zoom - frame.height,
      };
    })
    .onUpdate((event) => {
      const start = panStart.current;
      if (!start) return;
      const patch: { focusX?: number; focusY?: number } = {};
      if (start.overflowX > 0.5)
        patch.focusX = Math.round(
          clampPercent(
            start.originFocusX - (event.translationX / start.overflowX) * 100,
          ),
        );
      if (start.overflowY > 0.5)
        patch.focusY = Math.round(
          clampPercent(
            start.originFocusY - (event.translationY / start.overflowY) * 100,
          ),
        );
      if (patch.focusX !== undefined || patch.focusY !== undefined)
        onChange(patch);
    })
    .onFinalize(() => {
      panStart.current = null;
    });

  return (
    <SheetSection label={t("profile.inspector.crop.title")}>
      <FieldBody>
        <GestureDetector gesture={panGesture}>
          <View
            onLayout={onLayout}
            style={{ width: "100%", aspectRatio, borderRadius: 8 }}
          >
            <ProfileBlockCroppedImage
              uri={uri}
              assetHash={assetHash}
              focus={focus}
              containerStyle={{
                width: "100%",
                height: "100%",
                borderRadius: 8,
              }}
            />
          </View>
        </GestureDetector>
        <Typography level="body-xs" textColor="muted">
          {t("profile.inspector.crop.hint")}
        </Typography>
        <Box gap={1}>
          <Typography level="body-xs" weight="bold">
            {t("profile.inspector.crop.zoom")}
          </Typography>
          <Slider
            min={1}
            max={PROFILE_IMAGE_MAX_ZOOM}
            step={0.05}
            value={focus.zoom}
            onChange={(value) => {
              const zoom = Array.isArray(value) ? value[0] : value;
              onChange({ zoom: zoom <= 1 ? undefined : zoom });
            }}
          />
        </Box>
      </FieldBody>
      {isProfileImageFocusAdjusted(focus) ? (
        <SheetRow
          label={t("profile.editor.resetCrop")}
          icon={ArrowCounterClockwiseIcon}
          onPress={() =>
            onChange({ focusX: undefined, focusY: undefined, zoom: undefined })
          }
        />
      ) : null}
    </SheetSection>
  );
};
