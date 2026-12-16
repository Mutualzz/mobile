import { ColorInput } from "@components/ColorInput";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import {
  useProfileFontLabel,
  ProfileFontPickerPage,
} from "@components/Profile/editor/ProfileFontPickerPage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { UserDisplayName } from "@components/User/UserDisplayName";
import { SettingsSection } from "@components/UserSettings/SettingsField";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type APIDisplayNameStyle,
  DISPLAY_NAME_EFFECTS,
  type DisplayNameEffect,
} from "@mutualzz/types";
import type { ColorLike } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const EFFECTS_WITH_COLOR: DisplayNameEffect[] = [
  "glow",
  "neon",
  "shadow",
  "outline",
];

interface EffectTileProps {
  label: string;
  selected: boolean;
  previewStyle: APIDisplayNameStyle;
  userId?: string;
  onPress: () => void;
}

const EffectTile = ({
  label,
  selected,
  previewStyle,
  userId,
  onPress,
}: EffectTileProps) => {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        styles.tile,
        {
          borderColor: String(
            selected ? theme.colors.primary : theme.colors.neutral,
          ),
          borderWidth: selected ? 2 : 1,
        },
      ]}
    >
      <UserDisplayName
        userId={userId}
        nameStyle={previewStyle}
        level="title-md"
        weight={700}
      >
        Aa
      </UserDisplayName>
      <Typography level="body-xs" numberOfLines={1}>
        {label}
      </Typography>
    </Pressable>
  );
};

interface Props {
  value: APIDisplayNameStyle | null;
  onChange: (style: APIDisplayNameStyle | null) => void;
  showFont?: boolean;
}

export const ProfileNameStylePage = observer(
  ({ value, onChange, showFont = true }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const [style, setStyle] = useState<APIDisplayNameStyle | null>(value);
    const userId = app.account?.id;
    const fontLabel = useProfileFontLabel(style?.font);

    const update = (patch: Partial<APIDisplayNameStyle>) => {
      const next = { ...style, ...patch };
      const cleaned = Object.values(next).some(Boolean) ? next : null;
      setStyle(cleaned);
      onChange(cleaned);
    };

    const effect = style?.effect ?? null;
    const showEffectColor = !!effect && EFFECTS_WITH_COLOR.includes(effect);

    const openFontPicker = () =>
      page.push(
        <ProfileFontPickerPage
          value={style?.font ?? null}
          description={t("profile.inspector.appearance.nameFontDescription")}
          onChange={(font) => update({ font })}
        />,
        {
          key: "profile-name-font",
          title: t("profile.inspector.appearance.nameFont"),
          size: "tall",
        },
      );

    return (
      <SheetPage>
        <View style={styles.body}>
          <Paper variant="soft" style={styles.preview}>
            <UserDisplayName userId={userId} nameStyle={style} level="title-md">
              {app.account?.displayName ?? ""}
            </UserDisplayName>
          </Paper>

          {showFont ? (
            <SettingsSection title={t("profile.inspector.appearance.nameFont")}>
              <SheetRow
                label={fontLabel}
                description={t(
                  "profile.inspector.appearance.nameFontDescription",
                )}
                caret
                onPress={openFontPicker}
              />
            </SettingsSection>
          ) : null}

          <SettingsSection title={t("profile.inspector.appearance.nameColor")}>
            <Typography level="body-xs" textColor="muted">
              {t("profile.inspector.appearance.nameColorDescription")}
            </Typography>
            <ColorInput
              pickerTitle={t("profile.inspector.appearance.nameColor")}
              value={(style?.color ?? "#ffffff") as ColorLike}
              onChange={(color: ColorLike) => {
                if (typeof color !== "string" || !color) return;
                update({ color });
              }}
              allowGradient
              fullWidth
            />
            {style?.color ? (
              <Button
                size="sm"
                color="neutral"
                variant="plain"
                onPress={() => update({ color: null })}
                style={styles.reset}
              >
                {t("profile.inspector.appearance.resetNameColor")}
              </Button>
            ) : null}
          </SettingsSection>

          <SettingsSection title={t("profile.inspector.appearance.nameEffect")}>
            <View accessibilityRole="radiogroup" style={styles.grid}>
              <EffectTile
                label={t("profile.inspector.appearance.effects.none")}
                selected={!effect}
                previewStyle={{ ...style, effect: null }}
                userId={userId}
                onPress={() => update({ effect: null })}
              />
              {DISPLAY_NAME_EFFECTS.map((effectOption) => (
                <EffectTile
                  key={effectOption}
                  label={t(
                    `profile.inspector.appearance.effects.${effectOption}`,
                  )}
                  selected={effect === effectOption}
                  previewStyle={{ ...style, effect: effectOption }}
                  userId={userId}
                  onPress={() => update({ effect: effectOption })}
                />
              ))}
            </View>
          </SettingsSection>

          {showEffectColor ? (
            <SettingsSection
              title={t("profile.inspector.appearance.effectColor")}
            >
              <Typography level="body-xs" textColor="muted">
                {t("profile.inspector.appearance.effectColorDescription")}
              </Typography>
              <ColorInput
                pickerTitle={t("profile.inspector.appearance.effectColor")}
                value={(style?.effectColor ?? "#ffffff") as ColorLike}
                onChange={(effectColor: ColorLike) => {
                  if (typeof effectColor !== "string" || !effectColor) return;
                  update({ effectColor });
                }}
                fullWidth
              />
              {style?.effectColor ? (
                <Button
                  size="sm"
                  color="neutral"
                  variant="plain"
                  onPress={() => update({ effectColor: null })}
                  style={styles.reset}
                >
                  {t("profile.inspector.appearance.resetEffectColor")}
                </Button>
              ) : null}
            </SettingsSection>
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
  preview: {
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tile: {
    width: "23%",
    flexGrow: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  reset: {
    alignSelf: "flex-start",
  },
});
