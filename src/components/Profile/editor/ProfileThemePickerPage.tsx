import { SheetPage } from "@components/Sheet/SheetPage";
import { ThemeList } from "@components/Theme/ThemeList";
import { useSheetPage } from "@hooks/useSheet";
import type { APIProfileTheme } from "@mutualzz/types";
import type { Theme } from "@stores/objects/Theme";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

export const createProfileThemeSnapshot = (theme: Theme): APIProfileTheme =>
  ({
    sourceId: theme.id,
    name: theme.name,
    type: theme.type,
    style: theme.style,
    colors: JSON.parse(JSON.stringify(theme.colors)),
    typographyColors: JSON.parse(JSON.stringify(theme.typography.colors)),
  }) as APIProfileTheme;

interface Props {
  value: APIProfileTheme | null;
  onChange: (theme: APIProfileTheme | null) => void;
}

export const ProfileThemePickerPage = observer(({ value, onChange }: Props) => {
  const { t } = useTranslation("settings");
  const page = useSheetPage();

  const pick = (theme: APIProfileTheme | null) => {
    onChange(theme);
    void page.pop();
  };

  return (
    <SheetPage>
      <View style={styles.body}>
        <ThemeList
          selectedId={value?.sourceId ?? null}
          onSelect={(theme) => pick(createProfileThemeSnapshot(theme))}
          noneLabel={t("profile.inspector.appearance.noTheme")}
          onSelectNone={() => pick(null)}
          customLabel={t("profile.inspector.appearance.yourThemes")}
        />
      </View>
    </SheetPage>
  );
});

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
});
