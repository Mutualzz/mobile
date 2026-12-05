import { ProfileBlockLoopingVideo } from "@components/Profile/shared/ProfileBlockLoopingVideo";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import type { MobileProfileGalleryBlock } from "@mutualzz/types";
import { ImageFormat } from "@mutualzz/types";
import {
  isProfileImageVideoUrl,
  resolveProfileImageBlockUrl,
} from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { UserProfile } from "@stores/objects/UserProfile";
import { Image } from "expo-image";
import {
  CaretLeftIcon,
  CaretRightIcon,
  ImagesIcon,
} from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

const SLIDESHOW_INTERVAL_MS = 4000;
const SLIDESHOW_FADE_MS = 600;
const GALLERY_GAP = 4;

const getGridColumns = (imageCount: number) => {
  if (imageCount <= 1) return 1;
  if (imageCount <= 4) return 2;
  if (imageCount <= 6) return 3;
  return 4;
};

const GalleryMedia = ({
  url,
  style,
  transition,
  onAspectRatio,
}: {
  url: string;
  style?: StyleProp<ViewStyle>;
  transition?: number;
  onAspectRatio?: (aspectRatio: number) => void;
}) => (
  <View style={[styles.media, style]}>
    {isProfileImageVideoUrl(url) ? (
      <ProfileBlockLoopingVideo key={url} uri={url} style={styles.fill} />
    ) : (
      <Image
        source={{ uri: url }}
        style={styles.fill}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={transition}
        onLoad={(event) => {
          const { width, height } = event.source;
          if (onAspectRatio && width > 0 && height > 0) {
            onAspectRatio(width / height);
          }
        }}
      />
    )}
  </View>
);

const SizedGalleryMedia = ({
  url,
  axis,
}: {
  url: string;
  axis: "width" | "height";
}) => {
  const [aspectRatio, setAspectRatio] = useState(1);
  return (
    <GalleryMedia
      url={url}
      onAspectRatio={setAspectRatio}
      style={
        axis === "width"
          ? [styles.masonryItem, { aspectRatio }]
          : [styles.filmstripItem, { aspectRatio }]
      }
    />
  );
};

interface Props {
  block: MobileProfileGalleryBlock;
  profile: UserProfile;
}

export function ProfileGalleryWidgetView({ block, profile }: Props) {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const layout = block.layout ?? "grid";

  const imageUrls = block.images
    .map((image) =>
      resolveProfileImageBlockUrl(image.src, (hash, animated) =>
        profile.constructBlockImageUrl(hash, ImageFormat.WebP, 512, animated),
      ),
    )
    .filter((imageUrl): imageUrl is string => !!imageUrl);

  const imageCount = imageUrls.length;
  const safeIndex = imageCount > 0 ? Math.min(activeIndex, imageCount - 1) : 0;
  const goTo = (index: number) =>
    setActiveIndex((index + imageCount) % imageCount);

  const autoAdvance =
    layout === "slideshow" && imageCount > 1 && !prefersReducedMotion;

  useEffect(() => {
    if (!autoAdvance) return;
    const intervalId = setInterval(
      () => setActiveIndex((current) => (current + 1) % imageCount),
      SLIDESHOW_INTERVAL_MS,
    );
    return () => clearInterval(intervalId);
  }, [autoAdvance, imageCount]);

  if (imageCount === 0) {
    return (
      <View style={styles.empty}>
        <ImagesIcon
          size={28}
          color={String(theme.typography.colors.primary)}
          style={styles.faded}
        />
        <Typography level="body-xs" textColor="muted" style={styles.centered}>
          {t("profile.gallery.empty")}
        </Typography>
      </View>
    );
  }

  const dots = (
    <View style={styles.dots} pointerEvents="box-none">
      {imageUrls.map((imageUrl, index) => (
        <Pressable
          key={imageUrl + index}
          accessibilityRole="button"
          accessibilityLabel={t("profile.gallery.goTo", { number: index + 1 })}
          accessibilityState={{ selected: index === safeIndex }}
          hitSlop={6}
          onPress={() => goTo(index)}
          style={[styles.dot, { opacity: index === safeIndex ? 1 : 0.45 }]}
        />
      ))}
    </View>
  );

  const arrowButton = (direction: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        direction === -1
          ? t("profile.gallery.previous")
          : t("profile.gallery.next")
      }
      hitSlop={6}
      onPress={() => goTo(safeIndex + direction)}
      style={[
        styles.arrow,
        direction === -1 ? styles.arrowStart : styles.arrowEnd,
      ]}
    >
      {direction === -1 ? (
        <CaretLeftIcon size={16} color="#fff" weight="bold" />
      ) : (
        <CaretRightIcon size={16} color="#fff" weight="bold" />
      )}
    </Pressable>
  );

  if (layout === "carousel" || layout === "slideshow") {
    return (
      <View style={styles.fill}>
        <GalleryMedia
          url={imageUrls[safeIndex]}
          style={styles.fill}
          transition={
            layout === "slideshow" && !prefersReducedMotion
              ? SLIDESHOW_FADE_MS
              : undefined
          }
        />
        {imageCount > 1 ? (
          <>
            {layout === "carousel" ? (
              <>
                {arrowButton(-1)}
                {arrowButton(1)}
              </>
            ) : null}
            {dots}
          </>
        ) : null}
      </View>
    );
  }

  if (layout === "featured") {
    return (
      <View style={[styles.fill, styles.row]}>
        <View style={styles.featuredMain}>
          <GalleryMedia url={imageUrls[safeIndex]} style={styles.fill} />
        </View>
        {imageCount > 1 ? (
          <ScrollView
            style={styles.featuredSide}
            contentContainerStyle={styles.column}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
          >
            {imageUrls.map((imageUrl, index) => (
              <Pressable
                key={imageUrl + index}
                accessibilityRole="button"
                accessibilityLabel={t("profile.gallery.goTo", {
                  number: index + 1,
                })}
                accessibilityState={{ selected: index === safeIndex }}
                onPress={() => setActiveIndex(index)}
                style={[
                  styles.thumbnail,
                  { opacity: index === safeIndex ? 1 : 0.6 },
                ]}
              >
                <GalleryMedia url={imageUrl} style={styles.fill} />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
      </View>
    );
  }

  if (layout === "masonry") {
    const columnCount = imageCount <= 2 ? imageCount : 3;
    const columns = Array.from(
      { length: columnCount },
      (_column, columnIndex) =>
        imageUrls.filter(
          (_imageUrl, index) => index % columnCount === columnIndex,
        ),
    );
    return (
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.row}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
      >
        {columns.map((columnUrls, columnIndex) => (
          <View key={columnIndex} style={styles.masonryColumn}>
            {columnUrls.map((imageUrl, index) => (
              <SizedGalleryMedia
                key={imageUrl + index}
                url={imageUrl}
                axis="width"
              />
            ))}
          </View>
        ))}
      </ScrollView>
    );
  }

  if (layout === "filmstrip") {
    return (
      <ScrollView
        horizontal
        style={styles.fill}
        contentContainerStyle={styles.filmstrip}
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
      >
        {imageUrls.map((imageUrl, index) => (
          <SizedGalleryMedia
            key={imageUrl + index}
            url={imageUrl}
            axis="height"
          />
        ))}
      </ScrollView>
    );
  }

  const columnCount = getGridColumns(imageCount);
  const rows = Array.from(
    { length: Math.ceil(imageCount / columnCount) },
    (_row, rowIndex) =>
      imageUrls.slice(rowIndex * columnCount, (rowIndex + 1) * columnCount),
  );

  return (
    <View style={[styles.fill, styles.column]}>
      {rows.map((rowUrls, rowIndex) => (
        <View key={rowIndex} style={[styles.gridRow, styles.row]}>
          {Array.from({ length: columnCount }, (_column, columnIndex) => {
            const imageUrl = rowUrls[columnIndex];
            return (
              <View key={columnIndex} style={styles.gridCell}>
                {imageUrl ? (
                  <GalleryMedia url={imageUrl} style={styles.fill} />
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  media: {
    overflow: "hidden",
  },
  fill: {
    width: "100%",
    height: "100%",
  },
  row: {
    flexDirection: "row",
    gap: GALLERY_GAP,
  },
  column: {
    gap: GALLERY_GAP,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 12,
  },
  faded: {
    opacity: 0.5,
  },
  centered: {
    textAlign: "center",
  },
  dots: {
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ffffff",
  },
  arrow: {
    position: "absolute",
    top: "50%",
    marginTop: -14,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
  arrowStart: {
    left: 8,
  },
  arrowEnd: {
    right: 8,
  },
  featuredMain: {
    flex: 3,
    minWidth: 0,
    height: "100%",
  },
  featuredSide: {
    flex: 1,
    minWidth: 0,
  },
  thumbnail: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 4,
    overflow: "hidden",
  },
  masonryColumn: {
    flex: 1,
    minWidth: 0,
    gap: GALLERY_GAP,
  },
  masonryItem: {
    width: "100%",
  },
  filmstrip: {
    height: "100%",
    gap: GALLERY_GAP,
  },
  filmstripItem: {
    height: "100%",
  },
  gridRow: {
    flex: 1,
  },
  gridCell: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
  },
});
