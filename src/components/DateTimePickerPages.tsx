import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import {
  Box,
  Calendar,
  TimePicker,
  type WeekdayIndex,
} from "@mutualzz/ui-native";
import { useCalendars } from "expo-localization";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface PickerPageProps {
  value: Date;
  onChange: (date: Date) => void;
  min?: Date;
  max?: Date;
}

export const useDeviceCalendarFormat = () => {
  const [deviceCalendar] = useCalendars();

  const hourCycle: "h12" | "h23" | undefined =
    deviceCalendar?.uses24hourClock == null
      ? undefined
      : deviceCalendar.uses24hourClock
        ? "h23"
        : "h12";
  const weekStartsOn = deviceCalendar?.firstWeekday
    ? (((deviceCalendar.firstWeekday - 1) % 7) as WeekdayIndex)
    : undefined;

  return { hourCycle, weekStartsOn };
};

const usePickerDraft = ({ value, onChange }: PickerPageProps) => {
  const page = useSheetPage();
  const [draft, setDraft] = useState(value);

  const confirm = () => {
    onChange(draft);
    if (page.isRoot) void page.close();
    else page.pop();
  };

  return { draft, setDraft, confirm };
};

const PickerPageShell = ({
  onConfirm,
  children,
}: {
  onConfirm: () => void;
  children: ReactNode;
}) => {
  const { t } = useTranslation("common");

  return (
    <SheetPage
      footer={<SheetFooter label={t("datePicker.done")} onPress={onConfirm} />}
    >
      <Box p={3} gap={4}>
        {children}
      </Box>
    </SheetPage>
  );
};

export const DatePickerPage = (props: PickerPageProps) => {
  const { i18n } = useTranslation();
  const { weekStartsOn } = useDeviceCalendarFormat();
  const { draft, setDraft, confirm } = usePickerDraft(props);

  return (
    <PickerPageShell onConfirm={confirm}>
      <Calendar
        value={draft}
        onChange={setDraft}
        min={props.min}
        max={props.max}
        locale={i18n.language}
        weekStartsOn={weekStartsOn}
      />
    </PickerPageShell>
  );
};

export const TimePickerPage = (props: PickerPageProps) => {
  const { i18n } = useTranslation();
  const { hourCycle } = useDeviceCalendarFormat();
  const { draft, setDraft, confirm } = usePickerDraft(props);

  return (
    <PickerPageShell onConfirm={confirm}>
      <TimePicker
        value={draft}
        onChange={setDraft}
        min={props.min}
        max={props.max}
        locale={i18n.language}
        hourCycle={hourCycle}
      />
    </PickerPageShell>
  );
};

export const DateTimePickerPage = (props: PickerPageProps) => {
  const { i18n } = useTranslation();
  const { hourCycle, weekStartsOn } = useDeviceCalendarFormat();
  const { draft, setDraft, confirm } = usePickerDraft(props);

  return (
    <PickerPageShell onConfirm={confirm}>
      <Calendar
        value={draft}
        onChange={setDraft}
        min={props.min}
        max={props.max}
        locale={i18n.language}
        weekStartsOn={weekStartsOn}
      />
      <TimePicker
        value={draft}
        onChange={setDraft}
        min={props.min}
        max={props.max}
        locale={i18n.language}
        hourCycle={hourCycle}
      />
    </PickerPageShell>
  );
};
