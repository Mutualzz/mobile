import { IconButton } from "@components/IconButton";
import type {
  SheetPageEntity,
  SheetPageHeader,
} from "@components/Sheet/Sheet.types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Divider, Typography, useTheme } from "@mutualzz/ui-native";
import { ArrowLeftIcon, XIcon } from "phosphor-react-native";
import type { ReactNode, RefObject } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View, type Text } from "react-native";

const HEADER_ICON_SIZE = 22;
const HEADER_SLOT_SIZE = 44;
const HERO_ICON_SIZE = 18;

const HERO_HIT_SLOP = 10;
const HERO_SURFACE_ALPHA = 72;
const HERO_BORDER_ALPHA = 15;
const ENTITY_AVATAR_SIZE = 32;

interface SheetHeroButtonProps {
  accessibilityLabel: string;
  disabled?: boolean;
  onPress?: () => void;
  children: ReactNode;
}

export function SheetHeroButton({
  accessibilityLabel,
  disabled,
  onPress,
  children,
}: SheetHeroButtonProps) {
  const { theme } = useTheme();

  return (
    <IconButton
      variant="plain"
      size="sm"
      padding={6}
      hitSlop={HERO_HIT_SLOP}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={{
        borderRadius: 9999,
        borderWidth: 1,
        backgroundColor: formatColor(theme.colors.surface, {
          alpha: HERO_SURFACE_ALPHA,
          format: "hexa",
        }),
        borderColor: formatColor(theme.colors.neutral, {
          alpha: HERO_BORDER_ALPHA,
          format: "hexa",
        }),
      }}
    >
      {children}
    </IconButton>
  );
}

interface SheetHeaderProps {
  variant?: Exclude<SheetPageHeader, "none">;
  title?: string;
  titleNode?: ReactNode;
  subtitle?: string;
  subtitleNode?: ReactNode;
  entity?: SheetPageEntity;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  depth?: number;
  showDivider?: boolean;
  titleRef?: RefObject<Text | null> | null;
  locked?: boolean;
  onBack?: () => void;
  onClose?: () => void;
}

export function SheetHeader({
  variant = "default",
  title,
  titleNode,
  subtitle,
  subtitleNode,
  entity,
  headerLeft,
  headerRight,
  depth = 1,
  showDivider = false,
  titleRef,
  locked = false,
  onBack,
  onClose,
}: SheetHeaderProps) {
  const { t } = useTranslation("common");
  const showBack = depth > 1;
  const leadingLabel = showBack ? t("back") : t("close");
  const handleLeading = showBack ? onBack : onClose;

  if (variant === "hero") {
    return (
      <View pointerEvents="box-none" style={styles.heroRow}>
        <SheetHeroButton
          accessibilityLabel={leadingLabel}
          disabled={locked}
          onPress={handleLeading}
        >
          {showBack ? (
            <ArrowLeftIcon size={HERO_ICON_SIZE} weight="bold" />
          ) : (
            <XIcon size={HERO_ICON_SIZE} weight="bold" />
          )}
        </SheetHeroButton>
        {headerRight ?? null}
      </View>
    );
  }

  const headerTitle = variant === "entity" ? entity?.name : title;
  const headerTitleNode = variant === "entity" ? entity?.nameNode : titleNode;
  const headerSubtitle = variant === "entity" ? entity?.detail : subtitle;
  const headerSubtitleNode =
    variant === "entity" ? entity?.detailNode : subtitleNode;

  return (
    <View>
      <Box style={styles.row}>
        <View style={styles.slot}>
          {showBack ? (
            <IconButton
              size={HEADER_ICON_SIZE}
              padding={11}
              accessibilityLabel={t("back")}
              disabled={locked}
              onPress={onBack}
            >
              <ArrowLeftIcon size={HEADER_ICON_SIZE} weight="bold" />
            </IconButton>
          ) : (
            (headerLeft ?? null)
          )}
        </View>
        <View style={styles.titleBlock}>
          {variant === "entity" && entity?.avatar ? (
            <View style={styles.entityAvatar}>{entity.avatar}</View>
          ) : null}
          <View style={variant === "entity" ? styles.entityText : styles.text}>
            {headerTitleNode ? (
              <View
                accessible
                accessibilityRole="header"
                accessibilityLabel={headerTitle}
                style={
                  variant === "entity" ? undefined : styles.centeredSubtitle
                }
              >
                {headerTitleNode}
              </View>
            ) : headerTitle ? (
              <Typography
                ref={titleRef ?? undefined}
                level="body-lg"
                weight={700}
                truncate="single"
                accessibilityRole="header"
                style={variant === "entity" ? undefined : styles.centeredText}
              >
                {headerTitle}
              </Typography>
            ) : null}
            {headerSubtitleNode ? (
              <View
                style={
                  variant === "entity" ? undefined : styles.centeredSubtitle
                }
              >
                {headerSubtitleNode}
              </View>
            ) : headerSubtitle ? (
              <Typography
                level="body-xs"
                textColor="muted"
                truncate="single"
                style={variant === "entity" ? undefined : styles.centeredText}
              >
                {headerSubtitle}
              </Typography>
            ) : null}
          </View>
        </View>
        <View style={styles.slot}>
          {headerRight ?? (
            <IconButton
              size={HEADER_ICON_SIZE}
              padding={11}
              accessibilityLabel={t("close")}
              disabled={locked}
              onPress={onClose}
            >
              <XIcon size={HEADER_ICON_SIZE} weight="bold" />
            </IconButton>
          )}
        </View>
      </Box>
      {showDivider ? (
        <Divider lineColor="muted" style={styles.divider} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    paddingHorizontal: 8,
  },
  slot: {
    minWidth: HEADER_SLOT_SIZE,
    height: HEADER_SLOT_SIZE,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minWidth: 0,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  entityText: {
    flexShrink: 1,
    minWidth: 0,
  },
  centeredText: {
    textAlign: "center",
  },
  centeredSubtitle: {
    alignItems: "center",
  },
  entityAvatar: {
    width: ENTITY_AVATAR_SIZE,
    height: ENTITY_AVATAR_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    opacity: 0.5,
  },
  heroRow: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    zIndex: 2,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
