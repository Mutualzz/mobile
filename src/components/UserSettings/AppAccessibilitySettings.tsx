import {
  SettingsScroll,
  SettingsSection,
  SettingsSelectRow,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import {
  COSMETIC_ANIMATION_MODE_OPTIONS,
  type CosmeticAnimationMode,
} from "@mutualzz/types";
import {
  type AppLocale,
  localeNativeNames,
  supportedLocales,
} from "@mutualzz/i18n";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getPreferredLocale, setPreferredLocale } from "../../i18n";

const AppLanguageSettings = observer(() => {
  const { t } = useTranslation("common");
  const openPicker = useSettingsOptionSheet();
  const [preferredLocale, setPreferredLocaleState] = useState<
    AppLocale | "system"
  >("system");

  useEffect(() => {
    void getPreferredLocale().then((locale) => {
      setPreferredLocaleState(locale ?? "system");
    });
  }, []);

  const selectLocale = (locale: AppLocale | "system") => {
    setPreferredLocaleState(locale);
    void setPreferredLocale(locale);
  };

  const selectedLocaleLabel =
    preferredLocale === "system"
      ? t("language.systemDefault")
      : localeNativeNames[preferredLocale];

  return (
    <SettingsSection title={t("language.title")}>
      <SettingsSelectRow
        title={t("language.title")}
        description={t("language.description")}
        value={selectedLocaleLabel}
        onPress={() =>
          openPicker({
            key: "language-picker",
            title: t("language.title"),
            caption: t("language.description"),
            options: [
              { value: "system", label: t("language.systemDefault") },
              ...supportedLocales.map((locale) => ({
                value: locale,
                label: localeNativeNames[locale],
              })),
            ],
            selected: preferredLocale,
            onSelect: (value) => selectLocale(value as AppLocale | "system"),
            size: "tall",
          })
        }
      />
    </SettingsSection>
  );
});

export const AppAccessibilitySettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const openPicker = useSettingsOptionSheet();
  const settings = app.settings;

  if (!settings) return null;

  return (
    <SettingsScroll>
      <SettingsSection title={t("accessibility.title")}>
        <SettingsToggleRow
          title={t("accessibility.reducedMotion")}
          description={t("accessibility.reducedMotionDescription")}
          checked={settings.reducedMotion}
          onChange={(checked) => {
            settings.patchSettings({ reducedMotion: checked });
            void settings.sync();
          }}
        />
        <SettingsSelectRow
          title={t("accessibility.cosmeticAnimation")}
          description={t("accessibility.cosmeticAnimationDescription")}
          value={t(
            `accessibility.cosmeticAnimationModes.${settings.cosmeticAnimation}`,
          )}
          onPress={() =>
            openPicker({
              key: "cosmetic-animation-picker",
              title: t("accessibility.cosmeticAnimation"),
              caption: t("accessibility.cosmeticAnimationDescription"),
              options: COSMETIC_ANIMATION_MODE_OPTIONS.map((mode) => ({
                value: mode,
                label: t(`accessibility.cosmeticAnimationModes.${mode}`),
              })),
              selected: settings.cosmeticAnimation,
              onSelect: (value) => {
                settings.patchSettings({
                  cosmeticAnimation: value as CosmeticAnimationMode,
                });
                void settings.sync();
              },
            })
          }
        />
        <SettingsToggleRow
          title={t("accessibility.highContrast")}
          description={t("accessibility.highContrastDescription")}
          checked={settings.highContrast}
          onChange={(checked) => {
            settings.patchSettings({ highContrast: checked });
            void settings.sync();
          }}
        />
      </SettingsSection>
      <AppLanguageSettings />
    </SettingsScroll>
  );
});
