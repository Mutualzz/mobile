import {
  DatePickerPage,
  DateTimePickerPage,
} from "@components/DateTimePickerPages";
import { useSheetPage } from "@hooks/useSheet";
import { type APIDatePickerSettings, DatePickerStyle } from "@mutualzz/types";
import dayjs from "dayjs";
import { CalendarBlankIcon } from "phosphor-react-native";
import { useTheme } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";
import { PickerField } from "./PickerField";

const ALMOST_A_MINUTE_MS = 59_999;
const MINUTE_MS = 60_000;

interface Props {
  picker: Pick<APIDatePickerSettings, "style" | "min" | "max">;
  value: string;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

const clampDate = (date: Date, min?: Date, max?: Date) => {
  if (min && date < min) return min;
  return max && date > max ? max : date;
};

const roundUpToMinute = (date: Date) =>
  new Date(
    Math.floor((date.getTime() + ALMOST_A_MINUTE_MS) / MINUTE_MS) * MINUTE_MS,
  );

export const DateField = ({
  picker,
  value,
  label,
  placeholder,
  disabled,
  onChange,
}: Props) => {
  const { i18n, t } = useTranslation("chat");
  const { theme } = useTheme();
  const page = useSheetPage();
  const isDateOnly = picker.style === DatePickerStyle.Date;
  const emptyText =
    placeholder ??
    t(isDateOnly ? "components.pickDate" : "components.pickTime");

  const toDate = (time: string | undefined) =>
    time ? dayjs(time).toDate() : undefined;
  const picked = toDate(value);
  const earliest = toDate(picker.min);
  const min = earliest && !isDateOnly ? roundUpToMinute(earliest) : earliest;
  const max = toDate(picker.max);

  const openPicker = () => {
    const PickerPage = isDateOnly ? DatePickerPage : DateTimePickerPage;
    page.push(
      <PickerPage
        value={picked ?? clampDate(new Date(), min, max)}
        min={min}
        max={max}
        onChange={(date) =>
          onChange(
            isDateOnly
              ? dayjs(date).format("YYYY-MM-DD")
              : dayjs(date).startOf("minute").toISOString(),
          )
        }
      />,
      { key: "bot-date-picker", title: label, size: "tall" },
    );
  };

  return (
    <PickerField
      text={
        picked?.toLocaleString(i18n.language, {
          dateStyle: "medium",
          timeStyle: isDateOnly ? undefined : "short",
        }) ?? emptyText
      }
      label={label}
      icon={
        <CalendarBlankIcon size={16} color={theme.typography.colors.muted} />
      }
      isFilled={!!picked}
      disabled={disabled}
      onPress={openPicker}
    />
  );
};
