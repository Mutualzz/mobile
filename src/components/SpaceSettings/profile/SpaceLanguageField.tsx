import { SettingsSelectRow } from "@components/UserSettings/SettingsField";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useTranslation } from "react-i18next";

export const SPACE_LOCALE_NAMES: Record<string, string> = {
  ar: "العربية",
  az: "Azərbaycanca",
  bg: "Български",
  bn: "বাংলা",
  cs: "Čeština",
  da: "Dansk",
  de: "Deutsch",
  el: "Ελληνικά",
  en: "English",
  es: "Español",
  et: "Eesti",
  fa: "فارسی",
  fi: "Suomi",
  fil: "Filipino",
  fr: "Français",
  he: "עברית",
  hi: "हिन्दी",
  hr: "Hrvatski",
  hu: "Magyar",
  hy: "Հայերեն",
  id: "Bahasa Indonesia",
  it: "Italiano",
  ja: "日本語",
  ka: "ქართული",
  kk: "Қазақ тілі",
  ko: "한국어",
  lt: "Lietuvių",
  lv: "Latviešu",
  ms: "Bahasa Melayu",
  nl: "Nederlands",
  no: "Norsk",
  pl: "Polski",
  pt: "Português",
  "pt-BR": "Português (Brasil)",
  ro: "Română",
  ru: "Русский",
  sk: "Slovenčina",
  sl: "Slovenščina",
  sr: "Српски",
  sv: "Svenska",
  th: "ไทย",
  tr: "Türkçe",
  uk: "Українська",
  ur: "اردو",
  vi: "Tiếng Việt",
  "zh-CN": "简体中文",
  "zh-TW": "繁體中文",
};

const NO_LANGUAGE = "none";

export const languageName = (code: string) => SPACE_LOCALE_NAMES[code] ?? code;

interface Props {
  locale: string | null;
  onChange: (locale: string | null) => void;
  disabled?: boolean;
}

export const SpaceLanguageField = ({ locale, onChange, disabled }: Props) => {
  const { t } = useTranslation("space");
  const openOptions = useSettingsOptionSheet();

  const codes =
    locale && !SPACE_LOCALE_NAMES[locale]
      ? [...Object.keys(SPACE_LOCALE_NAMES), locale]
      : Object.keys(SPACE_LOCALE_NAMES);
  const options = codes
    .map((code) => ({ value: code, label: languageName(code) }))
    .sort((first, second) => first.label.localeCompare(second.label));

  return (
    <SettingsSelectRow
      title={t("profile.language")}
      description={t("profile.languageHint")}
      value={locale ? languageName(locale) : t("profile.noLanguage")}
      disabled={disabled}
      onPress={() =>
        openOptions({
          key: "space-language",
          title: t("profile.language"),
          size: "tall",
          options: [
            { value: NO_LANGUAGE, label: t("profile.noLanguage") },
            ...options,
          ],
          selected: locale ?? NO_LANGUAGE,
          onSelect: (value) => onChange(value === NO_LANGUAGE ? null : value),
        })
      }
    />
  );
};
