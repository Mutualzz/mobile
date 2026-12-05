import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { formatColor } from "@mutualzz/ui-core";
import type { APIChangelog } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { SparkleIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, View } from "react-native";

const WHATS_NEW_KEY = "whats-new";
const HERO_IMAGE_HEIGHT = 220;
const HERO_FADE_HEIGHT = 120;

const WhatsNewHero = observer(({ changelog }: { changelog: APIChangelog }) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const hasImage = Boolean(changelog.imageUrl);
  const primaryText = formatColor(theme.colors.primary);
  const primarySoft = formatColor(theme.colors.primary, {
    alpha: 12,
    format: "hexa",
  });

  const meta = (
    <View style={styles.meta}>
      <View style={styles.metaRow}>
        <View
          style={[
            styles.pill,
            {
              backgroundColor: formatColor(theme.colors.primary, {
                alpha: hasImage ? 12 : 16,
                format: "hexa",
              }),
              borderColor: formatColor(theme.colors.primary, {
                alpha: 26,
                format: "hexa",
              }),
            },
          ]}
        >
          <SparkleIcon size={12} weight="fill" color={primaryText} />
          <Typography
            level="body-xs"
            weight={700}
            style={{ color: primaryText, letterSpacing: 0.3 }}
          >
            {t("whatsNew.title")}
          </Typography>
        </View>
        <Typography level="body-xs" textColor="muted" weight={500}>
          {dayjs(changelog.publishedAt).format("MMM D, YYYY")}
        </Typography>
        {changelog.mobileVersion ? (
          <View
            style={[
              styles.versionPill,
              {
                backgroundColor: formatColor(theme.colors.neutral, {
                  alpha: 12,
                  format: "hexa",
                }),
              },
            ]}
          >
            <Typography level="body-xs" textColor="muted" weight={600}>
              v{changelog.mobileVersion}
            </Typography>
          </View>
        ) : null}
      </View>
      <Typography level="h4" weight={700} style={styles.title}>
        {changelog.title}
      </Typography>
    </View>
  );

  if (!changelog.imageUrl)
    return (
      <View style={[styles.softHero, { backgroundColor: primarySoft }]}>
        {meta}
      </View>
    );

  return (
    <View>
      <Image
        source={{ uri: changelog.imageUrl }}
        style={styles.heroImage}
        resizeMode="cover"
      />
      <View
        pointerEvents="none"
        style={[
          styles.heroFade,
          {
            backgroundColor: formatColor(theme.colors.surface, {
              alpha: 72,
              format: "hexa",
            }),
          },
        ]}
      />
      <View style={styles.heroMeta}>{meta}</View>
    </View>
  );
});

interface Props {
  changelog: APIChangelog;
  onAck?: () => Promise<void> | void;
}

const WhatsNewPage = observer(({ changelog, onAck }: Props) => {
  const { t } = useTranslation("common");
  const page = useSheetPage();
  const [acking, setAcking] = useState(false);

  const acknowledge = async () => {
    setAcking(true);
    try {
      await onAck?.();
    } catch {
      setAcking(false);
      return;
    }
    setAcking(false);
    void page.close();
  };

  return (
    <SheetPage
      banner={<WhatsNewHero changelog={changelog} />}
      footer={
        <SheetFooter
          label={t("gotIt")}
          pending={acking}
          onPress={() => void acknowledge()}
        />
      }
    >
      <View style={styles.body}>
        <MarkdownRenderer value={changelog.body} />
      </View>
    </SheetPage>
  );
});

export function useWhatsNewSheet() {
  const { show, openWhenIdle, isOpen } = useSheet();

  const prompt = useCallback(
    (changelog: APIChangelog, onAck: Props["onAck"]) => {
      if (isOpen(WHATS_NEW_KEY)) return;
      openWhenIdle(<WhatsNewPage changelog={changelog} onAck={onAck} />, {
        key: WHATS_NEW_KEY,
        header: "none",
        dismissible: false,
      });
    },
    [isOpen, openWhenIdle],
  );

  const preview = useCallback(
    (changelog: APIChangelog) =>
      show(<WhatsNewPage changelog={changelog} />, {
        key: WHATS_NEW_KEY,
        header: "hero",
      }),
    [show],
  );

  return { prompt, preview };
}

const styles = StyleSheet.create({
  meta: {
    gap: 10,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  versionPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  title: {
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  softHero: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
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
  heroMeta: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  body: {
    paddingTop: 12,
  },
});
