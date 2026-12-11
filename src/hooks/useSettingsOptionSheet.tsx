import type { SheetPageSize } from "@components/Sheet/Sheet.types";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { Typography } from "@mutualzz/ui-native";
import { useCallback, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

export interface SettingsOption {
  value: string;
  label: string;
  labelNode?: ReactNode;
}

interface SettingsOptionSheetConfig {
  key: string;
  title: string;
  caption?: string;
  options: SettingsOption[];
  selected: string;
  onSelect: (value: string) => void;
  size?: SheetPageSize;
}

const SettingsOptionPage = ({
  caption,
  options,
  selected,
  onSelect,
}: Omit<SettingsOptionSheetConfig, "key" | "title" | "size">) => {
  const page = useSheetPage();

  return (
    <SheetPage>
      <View style={styles.body}>
        {caption ? (
          <Typography level="body-sm" textColor="muted">
            {caption}
          </Typography>
        ) : null}
        <SheetSection>
          {options.map((option) => (
            <SheetRow
              key={option.value}
              label={option.label}
              labelNode={option.labelNode}
              selectionRole="radio"
              checked={option.value === selected}
              onPress={() => {
                onSelect(option.value);
                void page.close();
              }}
            />
          ))}
        </SheetSection>
      </View>
    </SheetPage>
  );
};

export function useSettingsOptionSheet() {
  const { show } = useSheet();

  return useCallback(
    ({ key, title, size, ...pageProps }: SettingsOptionSheetConfig) =>
      show(<SettingsOptionPage {...pageProps} />, {
        key,
        title,
        size: size ?? "fit",
      }),
    [show],
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
    paddingBottom: 8,
  },
});
