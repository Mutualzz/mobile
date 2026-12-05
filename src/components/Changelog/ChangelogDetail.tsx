import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { formatColor } from "@mutualzz/ui-core";
import type { APIChangelog, ChangelogPlatform } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import {
  Canvas,
  LinearGradient,
  RadialGradient,
  Rect,
  vec,
} from "@shopify/react-native-skia";
import dayjs from "dayjs";
import { SparkleIcon } from "phosphor-react-native";
import { useState, type ReactNode } from "react";
import { Image, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { ChangelogVersionPills } from "./ChangelogVersionPills";

const HERO_IMAGE_HEIGHT = 220;
const HERO_FADE_HEIGHT = 120;

interface ChangelogDetailProps {
  changelog: APIChangelog;
  badgeLabel?: string;
  platforms?: ChangelogPlatform[];
  footer?: ReactNode;
}

const useLayoutSize = () => {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height
        ? current
        : { width, height },
    );
  };

  return { size, onLayout };
};

export const ChangelogDetail = ({
  changelog,
  badgeLabel,
  platforms,
  footer,
}: ChangelogDetailProps) => {
  const { theme } = useTheme();
  const fade = useLayoutSize();
  const softHero = useLayoutSize();
  const hasImage = Boolean(changelog.imageUrl);
  const primary = formatColor(theme.colors.primary);
  const primarySoft = formatColor(theme.colors.primary, {
    alpha: 12,
    format: "hexa",
  });
  const dividerColor = formatColor(theme.typography.colors.muted, {
    alpha: 14,
    format: "hexa",
  });
  const surface = (alpha: number) =>
    formatColor(theme.colors.surface, { alpha, format: "hexa" });

  const heading = (
    <View style={styles.heading}>
      <View style={styles.metaRow}>
        {badgeLabel ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: primarySoft,
                borderColor: formatColor(theme.colors.primary, {
                  alpha: 26,
                  format: "hexa",
                }),
              },
            ]}
          >
            <SparkleIcon size={13} weight="fill" color={primary} />
            <Typography
              level="body-xs"
              weight={700}
              style={{ color: primary, letterSpacing: 0.4 }}
            >
              {badgeLabel}
            </Typography>
          </View>
        ) : null}
        <Typography level="body-xs" textColor="muted" weight={500}>
          {dayjs(changelog.publishedAt).format("MMM D, YYYY")}
        </Typography>
        <ChangelogVersionPills changelog={changelog} platforms={platforms} />
      </View>
      <Typography level="h4" weight={700} style={styles.title}>
        {changelog.title}
      </Typography>
    </View>
  );

  return (
    <View style={styles.container}>
      {changelog.imageUrl ? (
        <View style={styles.hero}>
          <Image
            source={{ uri: changelog.imageUrl }}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View
            pointerEvents="none"
            style={styles.heroFade}
            onLayout={fade.onLayout}
          >
            {fade.size.width > 0 ? (
              <Canvas style={StyleSheet.absoluteFill}>
                <Rect
                  x={0}
                  y={0}
                  width={fade.size.width}
                  height={fade.size.height}
                >
                  <LinearGradient
                    start={vec(0, fade.size.height)}
                    end={vec(0, 0)}
                    colors={[surface(100), surface(55), surface(0)]}
                    positions={[0, 0.42, 1]}
                  />
                </Rect>
              </Canvas>
            ) : null}
          </View>
          <View style={styles.heroHeading}>{heading}</View>
        </View>
      ) : (
        <View style={styles.softHero} onLayout={softHero.onLayout}>
          {softHero.size.width > 0 ? (
            <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
              <Rect
                x={0}
                y={0}
                width={softHero.size.width}
                height={softHero.size.height}
              >
                <RadialGradient
                  c={vec(
                    softHero.size.width * 0.12,
                    -softHero.size.height * 0.1,
                  )}
                  r={softHero.size.width * 0.9}
                  colors={[primarySoft, "transparent"]}
                  positions={[0, 0.58]}
                />
              </Rect>
            </Canvas>
          ) : null}
          {heading}
        </View>
      )}

      <View style={[styles.content, { paddingTop: hasImage ? 2 : 7 }]}>
        <View
          style={[
            styles.body,
            {
              backgroundColor: formatColor(theme.colors.neutral, {
                alpha: 6,
                format: "hexa",
              }),
              borderColor: dividerColor,
            },
          ]}
        >
          <MarkdownRenderer value={changelog.body} />
        </View>
        {footer ? (
          <View style={[styles.footer, { borderTopColor: dividerColor }]}>
            {footer}
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  heading: {
    alignItems: "flex-start",
    gap: 4,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 3,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 4.4,
    paddingVertical: 1.6,
    borderRadius: 999,
    borderWidth: 1,
  },
  title: {
    letterSpacing: -0.3,
  },
  hero: {
    width: "100%",
    overflow: "hidden",
  },
  heroImage: {
    width: "100%",
    height: HERO_IMAGE_HEIGHT,
  },
  heroFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: HERO_FADE_HEIGHT,
  },
  heroHeading: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 13,
    paddingBottom: 9,
  },
  softHero: {
    width: "100%",
    paddingHorizontal: 13,
    paddingTop: 13,
    paddingBottom: 4,
    overflow: "hidden",
  },
  content: {
    gap: 9,
    paddingHorizontal: 13,
    paddingBottom: 12,
  },
  body: {
    width: "100%",
    padding: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  footer: {
    paddingTop: 1,
    borderTopWidth: 1,
  },
});
