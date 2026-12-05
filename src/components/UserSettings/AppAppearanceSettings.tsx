import { useAppNavigation } from "@hooks/useAppNavigation";
import { AdaptiveIconSwatch } from "@components/UserSettings/AdaptiveIconSwatch";
import { ThemeList } from "@components/Theme/ThemeList";
import {
  SettingsCard,
  SettingsScroll,
} from "@components/UserSettings/SettingsField";
import { IconButton } from "@components/IconButton";
import { useAppStore } from "@hooks/useStores";
import {
  CheckIcon,
  MagnifyingGlassIcon,
  PaletteIcon,
  RepeatIcon,
} from "phosphor-react-native";
import {
  baseDarkTheme,
  baseLightTheme,
  type ColorLike,
} from "@mutualzz/ui-core";
import { Box, Divider, Typography, useTheme } from "@mutualzz/ui-native";
import type { Theme as StoreTheme } from "@stores/objects/Theme";
import { Theme } from "@stores/objects/Theme";
import {
  useScaledSquareSize,
  useScaledThemeSwatchSize,
} from "@utils/accessibilityLayout";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useColorScheme, Pressable, StyleSheet, View } from "react-native";

const SWATCH_SIZE = 64;

const SectionHeader = ({ title }: { title: string }) => (
  <Divider lineColor="muted" style={{ marginTop: 8, marginBottom: 4 }}>
    <Typography level="body-sm" weight={700}>
      {title}
    </Typography>
  </Divider>
);

const SelectionBadge = ({
  badgeIcon = "check",
}: {
  badgeIcon?: "check" | "sync";
}) => {
  const { theme } = useTheme();
  const badgeSize = useScaledSquareSize(24);

  return (
    <View
      style={{
        position: "absolute",
        top: -1,
        right: -2,
        width: badgeSize,
        height: badgeSize,
        borderRadius: badgeSize / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: theme.colors.primary,
        borderWidth: 2,
        borderColor: theme.colors.surface,
      }}
    >
      {badgeIcon === "sync" ? (
        <RepeatIcon size={14} color={theme.typography.colors.primary} />
      ) : (
        <CheckIcon size={14} color={theme.typography.colors.primary} />
      )}
    </View>
  );
};

const IconSwatch = ({
  primaryColor,
  selected,
  onPress,
  badgeIcon = "check",
  alwaysShowBadge = false,
}: {
  primaryColor: ColorLike;
  selected: boolean;
  onPress: () => void;
  badgeIcon?: "check" | "sync";
  alwaysShowBadge?: boolean;
}) => {
  const { theme } = useTheme();
  const swatchSize = useScaledThemeSwatchSize(SWATCH_SIZE);
  const showBadge = alwaysShowBadge || selected;
  const outline = 3;

  return (
    <Pressable onPress={onPress} style={{ paddingVertical: 4 }}>
      <View
        style={{
          position: "relative",
          width: swatchSize,
          height: swatchSize,
        }}
      >
        {selected && (
          <View
            style={{
              position: "absolute",
              top: -outline,
              left: -outline,
              width: swatchSize + outline * 2,
              height: swatchSize + outline * 2,
              borderRadius: (swatchSize + outline * 2) / 2,
              borderWidth: outline,
              borderColor: theme.colors.primary,
            }}
          />
        )}
        <AdaptiveIconSwatch primaryColor={primaryColor} />
        {showBadge && <SelectionBadge badgeIcon={badgeIcon} />}
      </View>
    </Pressable>
  );
};

const useThemeGroups = () => {
  const app = useAppStore();
  const defaultColorThemes = app.themes.all
    .filter((theme) => !theme.author)
    .filter((theme) => theme.id !== "baseDark" && theme.id !== "baseLight");
  const userThemes = app.themes.all.filter(
    (theme) => theme.author && !theme.spaceId,
  );
  return { defaultColorThemes, userThemes };
};

export const AppThemeSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;
  const { theme: currentTheme, changeTheme, type: currentType } = useTheme();
  const prefersDark = useColorScheme() === "dark";
  const { navigate } = useAppNavigation();
  const [deletingThemeId, setDeletingThemeId] = useState<string | null>(null);

  const openThemeCreator = () => {
    app.themeCreator.setSpaceId(null);
    navigate("/settings/theme-creator");
  };

  const browseThemes = () => {
    app.themeCreator.setSpaceId(null);
    app.themeCreator.setStartPage("library");
    navigate("/settings/theme-creator");
  };

  if (!settings) return null;

  const systemTheme = prefersDark ? baseDarkTheme : baseLightTheme;

  const handleThemeChange = (theme: StoreTheme) => {
    if (currentType && theme.id === currentTheme.id) return;

    changeTheme(Theme.toEmotion(theme));
    settings.setCurrentTheme(theme.id);
    app.themes.setCurrentTheme(theme.id);
    app.themes.setCurrentType(theme.type);
  };

  const handleSyncWithSystem = () => {
    if (!currentType) return;

    changeTheme(null);
    settings.setCurrentTheme(null);
    app.themes.setCurrentTheme(null);
    app.themes.setCurrentType(null);
  };

  const handleDeleteTheme = async (themeId: string) => {
    if (deletingThemeId) return;

    setDeletingThemeId(themeId);

    try {
      await app.rest.delete<{ id: string }>(`@me/themes/${themeId}`);
      const deletingCurrent = currentTheme.id === themeId;

      app.themes.remove(themeId);

      if (deletingCurrent) {
        changeTheme(Theme.toEmotion(systemTheme));
        settings.setCurrentTheme(systemTheme.id);
        app.themes.setCurrentTheme(systemTheme.id);
        app.themes.setCurrentType(systemTheme.type);
        void settings.sync();
      }
    } finally {
      setDeletingThemeId(null);
    }
  };

  return (
    <SettingsScroll>
      <SettingsCard gap={10}>
        <Box style={styles.header}>
          <Typography level="body-lg" weight={700}>
            {t("appearance.themes")}
          </Typography>
          <Box style={styles.headerActions}>
            <IconButton
              size="sm"
              variant="soft"
              accessibilityLabel={t("appearance.createCustomTheme")}
              onPress={openThemeCreator}
            >
              <PaletteIcon weight="fill" />
            </IconButton>
            <IconButton
              size="sm"
              variant="soft"
              accessibilityLabel={t("appearance.browseThemes")}
              onPress={browseThemes}
            >
              <MagnifyingGlassIcon weight="bold" />
            </IconButton>
          </Box>
        </Box>
        <ThemeList
          selectedId={currentType ? currentTheme.id : null}
          onSelect={handleThemeChange}
          noneLabel={t("appearance.syncWithSystem")}
          noneTheme={systemTheme}
          onSelectNone={handleSyncWithSystem}
          onDelete={(themeId) => void handleDeleteTheme(themeId)}
        />
      </SettingsCard>
    </SettingsScroll>
  );
});

export const AppIconSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;
  const { theme: currentTheme } = useTheme();
  const { defaultColorThemes, userThemes } = useThemeGroups();

  if (!settings) return null;

  const currentIconId = app.themes.currentIcon;

  const handleIconChange = (iconId: string | null) => {
    if (iconId === currentIconId) return;

    app.themes.setCurrentIcon(iconId);
    settings.setCurrentIcon(iconId);
    void settings.sync();
  };

  return (
    <SettingsScroll>
      <SettingsCard
        gap={12}
        title={t("appearance.icons")}
        description={t("appearance.iconsDescriptionMobile")}
      >
        <SectionHeader title={t("appearance.defaultIcons")} />
        <Box
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 10,
            paddingVertical: 8,
          }}
        >
          <IconSwatch
            primaryColor={currentTheme.colors.primary}
            selected={!currentIconId}
            badgeIcon={currentIconId ? "sync" : "check"}
            alwaysShowBadge
            onPress={() => handleIconChange(null)}
          />
          {defaultColorThemes.map((iconTheme) => (
            <IconSwatch
              key={`icon-${iconTheme.id}`}
              primaryColor={iconTheme.colors.primary}
              selected={currentIconId === iconTheme.id}
              onPress={() => handleIconChange(iconTheme.id)}
            />
          ))}
        </Box>

        {userThemes.length > 0 && (
          <>
            <SectionHeader title={t("appearance.yourIcons")} />
            <Box
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 10,
                paddingVertical: 8,
              }}
            >
              {userThemes.map((iconTheme) => (
                <IconSwatch
                  key={`user-icon-${iconTheme.id}`}
                  primaryColor={iconTheme.colors.primary}
                  selected={currentIconId === iconTheme.id}
                  onPress={() => handleIconChange(iconTheme.id)}
                />
              ))}
            </Box>
          </>
        )}
      </SettingsCard>
    </SettingsScroll>
  );
});

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minWidth: 0,
  },
  headerActions: {
    flexDirection: "row",
    gap: 6,
  },
});
