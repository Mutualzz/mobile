import { GoogleFontPicker } from "@components/FontPicker/GoogleFontPicker";
import { useCustomFontName } from "@components/FontPicker/useFonts";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

interface Props {
  value: string | null;
  description?: string;
  allowClear?: boolean;
  onChange: (font: string | null) => void;
}

export const useProfileFontLabel = (value: string | null | undefined) => {
  const { t } = useTranslation("settings");
  const customFontName = useCustomFontName(value);

  return !value
    ? t("profile.inspector.fontDefault")
    : value.startsWith("font:")
      ? (customFontName ?? t("fonts.uploaded"))
      : value;
};

export const ProfileFontPickerPage = observer(
  ({ value, description, allowClear = true, onChange }: Props) => {
    const app = useAppStore();
    const page = useSheetPage();
    const [current, setCurrent] = useState(value);

    const pick = (font: string | null) => {
      setCurrent(font);
      onChange(font);
      void page.pop();
    };

    return (
      <SheetPage scrollable={false}>
        <View style={styles.body}>
          <GoogleFontPicker
            value={current}
            allowClear={allowClear}
            description={description}
            fontOwnerId={app.account?.id}
            onChange={(font) => pick(font)}
          />
        </View>
      </SheetPage>
    );
  },
);

const styles = StyleSheet.create({
  body: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 16,
  },
});
