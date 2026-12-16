import {
  DatePickerPage,
  TimePickerPage,
} from "@components/DateTimePickerPages";
import { Timestamp } from "@components/Markdown/components/Timestamp";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { Typography } from "@mutualzz/ui-native";
import { formatAbsoluteTimestamp } from "@utils/formatTimestamp";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const FORMATS = [
  { style: "f", labelKey: "composer.timestamp.dateTime" },
  { style: "t", labelKey: "composer.timestamp.time" },
  { style: "D", labelKey: "composer.timestamp.date" },
  { style: "R", labelKey: "composer.timestamp.countdown" },
] as const;

type PickerStyle = (typeof FORMATS)[number]["style"];

interface Props {
  onInsert: (raw: string) => void;
}

export const TimestampPickerPage = ({ onInsert }: Props) => {
  const page = useSheetPage();
  const { t, i18n } = useTranslation("chat");
  const [selected, setSelected] = useState(() => new Date());
  const [style, setStyle] = useState<PickerStyle>("f");

  const seconds = Math.floor(selected.getTime() / 1000);
  const raw = `<t:${seconds}:${style}>`;

  const openDatePicker = () =>
    page.push(<DatePickerPage value={selected} onChange={setSelected} />, {
      key: "timestamp-date",
      title: t("composer.timestamp.date"),
      size: "tall",
    });

  const openTimePicker = () =>
    page.push(<TimePickerPage value={selected} onChange={setSelected} />, {
      key: "timestamp-time",
      title: t("composer.timestamp.time"),
      size: "tall",
    });

  const valueText = (text: string) => (
    <Typography level="body-sm" textColor="muted">
      {text}
    </Typography>
  );

  const insert = async () => {
    await page.close();
    onInsert(raw);
  };

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("composer.timestamp.insert")}
          onPress={() => void insert()}
        />
      }
    >
      <SheetSections>
        <SheetSection>
          <SheetRow
            label={t("composer.timestamp.date")}
            end={valueText(
              formatAbsoluteTimestamp(seconds, "D", i18n.language),
            )}
            caret
            onPress={openDatePicker}
          />
          <SheetRow
            label={t("composer.timestamp.time")}
            end={valueText(
              formatAbsoluteTimestamp(seconds, "t", i18n.language),
            )}
            caret
            onPress={openTimePicker}
          />
        </SheetSection>
        <SheetSection>
          {FORMATS.map((format) => (
            <SheetRow
              key={format.style}
              label={t(format.labelKey)}
              checked={style === format.style}
              selectionRole="radio"
              onPress={() => setStyle(format.style)}
            />
          ))}
        </SheetSection>
        <SheetSection label={t("composer.timestamp.showsAs")}>
          <View style={styles.preview}>
            <Typography level="body-sm">
              <Timestamp raw={raw} />
            </Typography>
          </View>
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

const styles = StyleSheet.create({
  preview: {
    padding: 12,
  },
});
