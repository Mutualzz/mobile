import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { SheetPage } from "@components/Sheet/SheetPage";
import {
  type BadgeFlag,
  type BitField,
  getOrderedBadges,
  isAlwaysVisibleBadge,
  normalizeBadgeSettings,
  type UserFlags,
} from "@mutualzz/bitfield";
import type { APIBadgeSettings } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { REST } from "@stores/REST.store";
import { observer } from "mobx-react-lite";
import {
  CaretDownIcon,
  CaretUpIcon,
  EyeIcon,
  EyeSlashIcon,
  LockSimpleIcon,
} from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, PixelRatio, StyleSheet, View } from "react-native";

const BADGE_ICON_SIZE = 24;

interface Props {
  flags: BitField<UserFlags>;
  value: APIBadgeSettings | null;
  onChange: (value: APIBadgeSettings | null) => void;
}

export const ProfileBadgesPage = observer(
  ({ flags, value, onChange }: Props) => {
    const { t } = useTranslation(["settings", "common"]);
    const { theme } = useTheme();
    const [settings, setSettings] = useState<APIBadgeSettings | null>(value);
    const iconColor = String(theme.typography.colors.muted);
    const imageSize = Math.round(BADGE_ICON_SIZE * PixelRatio.get());

    const badges = getOrderedBadges(flags.toBigInt(), settings?.order);
    const hiddenBadges = settings?.hidden ?? [];

    const apply = (next: APIBadgeSettings | null) => {
      setSettings(next);
      onChange(next);
    };

    const commit = (order: readonly string[], hidden: readonly string[]) =>
      apply(normalizeBadgeSettings({ order, hidden }));

    const move = (index: number, offset: number) => {
      const target = index + offset;
      if (target < 0 || target >= badges.length) return;
      const nextOrder = [...badges];
      const [moved] = nextOrder.splice(index, 1);
      nextOrder.splice(target, 0, moved);
      commit(nextOrder, hiddenBadges);
    };

    const toggleHidden = (badge: BadgeFlag) =>
      commit(
        settings?.order ?? [],
        hiddenBadges.includes(badge)
          ? hiddenBadges.filter((hiddenBadge) => hiddenBadge !== badge)
          : [...hiddenBadges, badge],
      );

    return (
      <SheetPage>
        <View style={styles.body}>
          <Typography level="body-xs" textColor="muted">
            {t("profile.inspector.appearance.badges.hintMobile")}
          </Typography>

          <View accessibilityRole="list" style={styles.list}>
            {badges.map((badge, index) => {
              const label = t(`common:badges.${badge}`);
              const alwaysShown = isAlwaysVisibleBadge(badge);
              const hidden = !alwaysShown && hiddenBadges.includes(badge);
              const toggleLabel = hidden
                ? t("profile.inspector.appearance.badges.show")
                : t("profile.inspector.appearance.badges.hide");

              return (
                <View key={badge} style={styles.row}>
                  <Image
                    source={{
                      uri: REST.makeCDNUrl(`/badges/${badge}`, {
                        format: "png",
                        size: imageSize,
                      }),
                    }}
                    style={[styles.icon, { opacity: hidden ? 0.4 : 1 }]}
                  />
                  <Typography
                    level="body-sm"
                    numberOfLines={1}
                    style={[styles.label, { opacity: hidden ? 0.5 : 1 }]}
                  >
                    {label}
                  </Typography>
                  <IconButton
                    padding={6}
                    disabled={index === 0}
                    accessibilityLabel={t(
                      "profile.inspector.appearance.badges.moveUp",
                      { badge: label },
                    )}
                    onPress={() => move(index, -1)}
                  >
                    <CaretUpIcon size={16} color={iconColor} />
                  </IconButton>
                  <IconButton
                    padding={6}
                    disabled={index === badges.length - 1}
                    accessibilityLabel={t(
                      "profile.inspector.appearance.badges.moveDown",
                      { badge: label },
                    )}
                    onPress={() => move(index, 1)}
                  >
                    <CaretDownIcon size={16} color={iconColor} />
                  </IconButton>
                  {alwaysShown ? (
                    <View
                      accessibilityLabel={t(
                        "profile.inspector.appearance.badges.alwaysShown",
                      )}
                      style={styles.lock}
                    >
                      <LockSimpleIcon size={16} color={iconColor} />
                    </View>
                  ) : (
                    <IconButton
                      padding={6}
                      accessibilityLabel={toggleLabel}
                      accessibilityState={{ checked: !hidden }}
                      onPress={() => toggleHidden(badge)}
                    >
                      {hidden ? (
                        <EyeSlashIcon size={16} color={iconColor} />
                      ) : (
                        <EyeIcon size={16} color={iconColor} />
                      )}
                    </IconButton>
                  )}
                </View>
              );
            })}
          </View>

          {settings ? (
            <Button
              size="sm"
              color="neutral"
              onPress={() => apply(null)}
              style={styles.reset}
            >
              {t("profile.inspector.appearance.badges.reset")}
            </Button>
          ) : null}
        </View>
      </SheetPage>
    );
  },
);

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  list: {
    gap: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  icon: {
    width: BADGE_ICON_SIZE,
    height: BADGE_ICON_SIZE,
  },
  label: {
    flex: 1,
    minWidth: 0,
  },
  lock: {
    padding: 6,
    opacity: 0.6,
  },
  reset: {
    alignSelf: "flex-start",
  },
});
