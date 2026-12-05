import { Timestamp } from "@components/Markdown/components/Timestamp";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import {
  Calendar,
  TimePicker,
  Typography,
  type WeekdayIndex,
} from "@mutualzz/ui-native";
import { formatAbsoluteTimestamp } from "@utils/formatTimestamp";
import { useCalendars } from "expo-localization";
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
type OpenPicker = "date" | "time";

interface Props {
  onInsert: (raw: string) => void;
}

export const TimestampPickerPage = ({ onInsert }: Props) => {
  const page = useSheetPage();
  const { t, i18n } = useTranslation("chat");
  const [deviceCalendar] = useCalendars();
  const [selected, setSelected] = useState(() => new Date());
  const [style, setStyle] = useState<PickerStyle>("f");
  const [openPicker, setOpenPicker] = useState<OpenPicker | null>(null);

  const seconds = Math.floor(selected.getTime() / 1000);
  const raw = `<t:${seconds}:${style}>`;

  const hourCycle =
    deviceCalendar?.uses24hourClock == null
      ? undefined
      : deviceCalendar.uses24hourClock
        ? "h23"
        : "h12";
  const weekStartsOn = deviceCalendar?.firstWeekday
    ? (((deviceCalendar.firstWeekday - 1) % 7) as WeekdayIndex)
    : undefined;

  const togglePicker = (picker: OpenPicker) =>
    setOpenPicker((current) => (current === picker ? null : picker));

  const valueText = (text: string, picker: OpenPicker) => (
    <Typography
      level="body-sm"
      textColor={openPicker === picker ? "primary" : "muted"}
    >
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
              "date",
            )}
            onPress={() => togglePicker("date")}
          />
          {openPicker === "date" ? (
            <View style={styles.picker}>
              <Calendar
                value={selected}
                onChange={setSelected}
                locale={i18n.language}
                weekStartsOn={weekStartsOn}
              />
            </View>
          ) : null}
          <SheetRow
            label={t("composer.timestamp.time")}
            end={valueText(
              formatAbsoluteTimestamp(seconds, "t", i18n.language),
              "time",
            )}
            onPress={() => togglePicker("time")}
          />
          {openPicker === "time" ? (
            <View style={styles.picker}>
              <TimePicker
                value={selected}
                onChange={setSelected}
                locale={i18n.language}
                hourCycle={hourCycle}
              />
            </View>
          ) : null}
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
  picker: {
    padding: 12,
  },
  preview: {
    padding: 12,
  },
});
