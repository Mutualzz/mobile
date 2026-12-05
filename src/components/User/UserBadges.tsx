import { useAppStore } from "@hooks/useStores";
import {
  type BadgeSettings,
  type BitField,
  getUserBadges,
  type UserFlags,
} from "@mutualzz/bitfield";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { REST } from "@stores/REST.store";
import { observer } from "mobx-react-lite";
import { CaretLeftIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, PixelRatio, Pressable, StyleSheet, View } from "react-native";

interface Props {
  flags: BitField<UserFlags>;
  settings?: BadgeSettings | null;
  size?: number;
  max?: number;
}

export const UserBadges = observer(
  ({ flags, settings, size = 20, max = 6 }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("common");
    const { theme } = useTheme();
    const [expanded, setExpanded] = useState(false);
    const badges = getUserBadges(flags.toBigInt(), settings);
    const overflowing = badges.length > max;
    const visibleBadges =
      overflowing && !expanded ? badges.slice(0, max - 1) : badges;
    const hiddenCount = overflowing ? badges.length - (max - 1) : 0;
    const imageSize = Math.round(size * PixelRatio.get());

    if (badges.length === 0) return null;

    return (
      <View
        accessibilityRole="list"
        accessibilityLabel={t("badges.label")}
        style={[
          styles.row,
          {
            borderColor: formatColor(theme.colors.neutral, {
              format: "hexa",
              alpha: 15,
            }),
            backgroundColor: formatColor(
              dynamicElevation(theme.colors.surface, 5),
              { alpha: 60, format: "hexa" },
            ),
          },
        ]}
      >
        {visibleBadges.map((badge) => (
          <Pressable
            key={badge}
            accessibilityRole="image"
            accessibilityLabel={t(`badges.${badge}`)}
            hitSlop={4}
            onPress={() => app.toasts.info(t(`badges.${badge}`))}
          >
            <Image
              source={{
                uri: REST.makeCDNUrl(`/badges/${badge}`, {
                  format: "png",
                  size: imageSize,
                }),
              }}
              style={{ width: size, height: size }}
            />
          </Pressable>
        ))}
        {overflowing && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            accessibilityLabel={
              expanded
                ? t("badges.showLess")
                : t("badges.more", { count: hiddenCount })
            }
            hitSlop={4}
            onPress={() => setExpanded((current) => !current)}
            style={[
              styles.moreChip,
              {
                height: size,
                minWidth: size,
                backgroundColor: formatColor(theme.colors.neutral, {
                  format: "hexa",
                  alpha: 15,
                }),
              },
            ]}
          >
            {expanded ? (
              <CaretLeftIcon
                size={Math.round(size * 0.55)}
                weight="bold"
                color={theme.typography.colors.muted}
              />
            ) : (
              <Typography
                textColor="muted"
                weight={600}
                style={{ fontSize: Math.round(size * 0.55) }}
              >
                +{hiddenCount}
              </Typography>
            )}
          </Pressable>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 6,
    marginTop: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  moreChip: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderRadius: 999,
  },
});
