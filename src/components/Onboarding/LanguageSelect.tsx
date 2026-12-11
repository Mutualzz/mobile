import { Button } from "@components/Button";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import {
  type AppLocale,
  localeNativeNames,
  supportedLocales,
} from "@mutualzz/i18n";
import { CaretDownIcon, TranslateIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { getPreferredLocale, setPreferredLocale } from "../../i18n";

export const LanguageSelect = () => {
  const { t } = useTranslation("common");
  const openPicker = useSettingsOptionSheet();
  const [locale, setLocale] = useState<AppLocale | "system">("system");

  useEffect(() => {
    void getPreferredLocale().then((preferred) =>
      setLocale(preferred ?? "system"),
    );
  }, []);

  const selectLocale = (nextLocale: AppLocale | "system") => {
    setLocale(nextLocale);
    void setPreferredLocale(nextLocale);
  };

  const selectedLabel =
    locale === "system"
      ? t("language.systemDefault")
      : localeNativeNames[locale];

  return (
    <View style={{ alignSelf: "center" }}>
      <Button
        size="sm"
        variant="outlined"
        color="neutral"
        accessibilityLabel={`${t("language.title")}, ${selectedLabel}`}
        startDecorator={<TranslateIcon />}
        endDecorator={<CaretDownIcon />}
        onPress={() =>
          openPicker({
            key: "language-picker",
            title: t("language.title"),
            options: [
              { value: "system", label: t("language.systemDefault") },
              ...supportedLocales.map((supportedLocale) => ({
                value: supportedLocale,
                label: localeNativeNames[supportedLocale],
              })),
            ],
            selected: locale,
            onSelect: (value) => selectLocale(value as AppLocale | "system"),
            size: "tall",
          })
        }
      >
        {selectedLabel}
      </Button>
    </View>
  );
};
