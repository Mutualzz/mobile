import { ProfileMarkdownContent } from "@components/Profile/shared/ProfileMarkdownContent";
import {
  resolveWidgetPadding,
  useWidgetTextAppearance,
  WidgetTextEffect,
} from "@components/Profile/widgets/widgetAppearance";
import { useAppStore } from "@hooks/useStores";
import type {
  MobileProfileQuoteBlock,
  ProfileBlockSize,
} from "@mutualzz/types";
import type { ColorLike } from "@mutualzz/ui-core";
import {
  dynamicElevation,
  formatColor,
  resolveProfileBlockCornerRadius,
} from "@mutualzz/ui-core";
import type { Theme } from "@emotion/react";
import { Box, Stack, Typography, useTheme } from "@mutualzz/ui-native";
import Color from "color";
import { QuotesIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

const readableTextColors = (background: string) => {
  const onDark = Color(background).isDark();
  return {
    body: onDark ? "#f5f5f5" : "#1a1a1a",
    muted: onDark ? "#c9c9c9" : "#4a4a4a",
  };
};

const LINE_CLAMP: Record<ProfileBlockSize, number> = { s: 2, m: 4, l: 8 };

const variantStyles = (preferEmbossed: boolean, theme: Theme) => {
  const accentBg = formatColor(theme.colors.primary, {
    darken: 25,
    format: "hexa",
  });
  const warningBg = dynamicElevation(
    formatColor(theme.colors.warning, { darken: 25, format: "hexa" }),
    preferEmbossed ? 5 : 1,
  );
  const accentText = readableTextColors(accentBg);
  const warningText = readableTextColors(warningBg);

  return {
    default: {
      background: dynamicElevation(
        theme.colors.surface,
        preferEmbossed ? 5 : 1,
      ),
      border: theme.colors.neutral,
      accent: theme.typography.colors.primary,
      text: theme.typography.colors.primary,
      mutedText: theme.typography.colors.muted,
    },
    accent: {
      background: accentBg,
      border: theme.colors.primary,
      accent: theme.typography.colors.accent,
      text: accentText.body,
      mutedText: accentText.muted,
    },
    warning: {
      background: warningBg,
      border: theme.colors.warning,
      accent: theme.typography.colors.secondary,
      text: warningText.body,
      mutedText: warningText.muted,
    },
  };
};

interface Props {
  block: MobileProfileQuoteBlock;
  size: ProfileBlockSize;
  ownerId?: string | null;
}

export function ProfileQuoteWidgetView({ block, size, ownerId }: Props) {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const variant = block.variant ?? "default";
  const preferEmbossed = app.settings?.preferEmbossed ?? false;
  const styles = variantStyles(preferEmbossed, theme)[variant];
  const hasCustomBackground =
    Boolean(block.backgroundColor?.trim()) || (block.appearance?.blur ?? 0) > 0;
  const { textStyle, fill } = useWidgetTextAppearance(block, ownerId);

  return (
    <Stack
      direction="column"
      style={{
        width: "100%",
        height: "100%",
        gap: 8,
        padding: resolveWidgetPadding(block, 12),
        borderRadius: resolveProfileBlockCornerRadius(block, "mobile"),
        borderWidth: block.appearance?.hideOutline ? 0 : 1,
        borderColor: styles.border as string,
        backgroundColor: hasCustomBackground
          ? "transparent"
          : styles.background,
        overflow: "hidden",
      }}
    >
      <QuotesIcon size={20} weight="fill" color={styles.accent} />
      <Box style={{ flex: 1, minHeight: 0 }}>
        {block.content ? (
          <WidgetTextEffect fill={fill}>
            <ProfileMarkdownContent
              value={block.content}
              lineClamp={LINE_CLAMP[size]}
              textColor={styles.text as ColorLike}
              textStyle={textStyle}
            />
          </WidgetTextEffect>
        ) : (
          <Typography
            level="body-sm"
            style={{ color: styles.mutedText as ColorLike }}
          >
            {t("profile.blocks.quote")}
          </Typography>
        )}
      </Box>
      {block.attribution && (
        <Typography
          level="body-xs"
          textColor={styles.mutedText as ColorLike}
          style={[textStyle, { fontStyle: "italic" }]}
        >
          — {block.attribution}
        </Typography>
      )}
    </Stack>
  );
}

export function ProfileQuoteWidgetExpandedContent({
  block,
  ownerId,
}: {
  block: MobileProfileQuoteBlock;
  ownerId?: string | null;
}) {
  const { textStyle, fill } = useWidgetTextAppearance(block, ownerId);

  return (
    <Stack direction="column" style={{ gap: 8 }}>
      {block.content ? (
        <WidgetTextEffect fill={fill}>
          <ProfileMarkdownContent value={block.content} textStyle={textStyle} />
        </WidgetTextEffect>
      ) : null}
      {block.attribution && (
        <Typography
          level="body-xs"
          textColor="muted"
          style={[textStyle, { fontStyle: "italic" }]}
        >
          — {block.attribution}
        </Typography>
      )}
    </Stack>
  );
}
