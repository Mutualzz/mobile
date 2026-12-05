import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import {
  Box,
  InputDefault,
  Typography,
  useTheme,
  type InputRootProps,
} from "@mutualzz/ui-native";
import type { AnyFieldApi } from "@tanstack/form-core";
import dayjs from "dayjs";
import { useState } from "react";
import { Pressable } from "react-native";
import { useTranslation } from "react-i18next";

interface ApiErrors {
  email?: string;
  globalName?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
  dateOfBirth?: string;
}

const MONTH_VALUES = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
] as const;

type MonthValue = (typeof MONTH_VALUES)[number];

const MonthPickerPage = ({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (month: MonthValue) => void;
}) => {
  const { t } = useTranslation("auth");
  const page = useSheetPage();

  return (
    <SheetPage>
      <SheetSection>
        {MONTH_VALUES.map((value) => (
          <SheetRow
            key={value}
            label={t(`dob.months.${value}`)}
            checked={value === selected}
            onPress={() => {
              onSelect(value);
              void page.close();
            }}
          />
        ))}
      </SheetSection>
    </SheetPage>
  );
};

const parseDobParts = (value: unknown) => {
  const parsed = dayjs(value instanceof Date ? value : String(value));
  if (!parsed.isValid()) {
    const fallback = dayjs().subtract(13, "year");
    return {
      month: fallback.format("MM"),
      day: fallback.format("D"),
      year: fallback.format("YYYY"),
    };
  }

  return {
    month: parsed.format("MM"),
    day: parsed.format("D"),
    year: parsed.format("YYYY"),
  };
};

export const DOBInput = ({
  apiErrors,
  field,
  label,
  ...props
}: InputRootProps & {
  field: AnyFieldApi;
  label: string;
  apiErrors: ApiErrors;
  required?: boolean;
}) => {
  const { t } = useTranslation("auth");
  const { theme } = useTheme();
  const { show } = useSheet();
  const [month, setMonth] = useState(
    () => parseDobParts(field.state.value).month,
  );
  const [day, setDay] = useState(() => parseDobParts(field.state.value).day);
  const [year, setYear] = useState(() => parseDobParts(field.state.value).year);

  const selectedMonthValue = MONTH_VALUES.find((value) => value === month);
  const selectedMonthName = selectedMonthValue
    ? t(`dob.months.${selectedMonthValue}`)
    : undefined;

  const commitDate = (nextMonth: string, nextDay: string, nextYear: string) => {
    if (!nextMonth || !nextDay || !nextYear) return;

    const parsed = dayjs(
      `${nextYear}-${nextMonth}-${nextDay.padStart(2, "0")}`,
      "YYYY-MM-DD",
      true,
    );
    if (!parsed.isValid()) return;

    const current = dayjs(field.state.value);
    if (current.isValid() && current.isSame(parsed, "day")) return;

    field.handleChange(parsed.toDate());
  };

  const maxYear = dayjs().subtract(13, "year").year();

  const openMonthPicker = () =>
    show(
      <MonthPickerPage
        selected={month}
        onSelect={(value) => {
          setMonth(value);
          commitDate(value, day, year);
          field.handleBlur();
        }}
      />,
      { key: "dob-month", title: t("dob.selectMonth") },
    );

  return (
    <Box
      style={{
        flexDirection: "column",
        gap: 8,
        width: "100%",
      }}
    >
      <Typography weight={500} level="body-sm">
        {label}{" "}
        {props.required && (
          <Typography variant="plain" color="danger">
            *
          </Typography>
        )}
      </Typography>

      <Box
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          width: "100%",
        }}
      >
        <Pressable
          onPress={openMonthPicker}
          style={{ flex: 1.4, minWidth: 0 }}
          accessibilityRole="button"
          accessibilityLabel={t("dob.selectMonth")}
        >
          <Box
            pointerEvents="none"
            style={{
              borderWidth: 1,
              borderColor: theme.colors.neutral,
              borderRadius: 6,
              paddingHorizontal: 12,
              paddingVertical: 10,
              backgroundColor: theme.colors.surface,
            }}
          >
            <Typography
              level="body-sm"
              textColor={selectedMonthName ? "primary" : "muted"}
              truncate="single"
            >
              {selectedMonthName ?? t("dob.month")}
            </Typography>
          </Box>
        </Pressable>

        <Box style={{ flex: 0.8, minWidth: 0 }}>
          <InputDefault
            fullWidth
            value={day}
            onChangeText={(text) => {
              setDay(text);
              commitDate(month, text, year);
            }}
            onBlur={field.handleBlur}
            placeholder={t("dob.day")}
            keyboardType="number-pad"
            maxLength={2}
          />
        </Box>

        <Box style={{ flex: 1, minWidth: 0 }}>
          <InputDefault
            fullWidth
            value={year}
            onChangeText={(text) => {
              setYear(text);
              commitDate(month, day, text);
            }}
            onBlur={field.handleBlur}
            placeholder={t("dob.year")}
            keyboardType="number-pad"
            maxLength={4}
          />
        </Box>
      </Box>

      {!field.state.meta.isValid && field.state.meta.isTouched && (
        <Typography variant="plain" color="danger" level="body-sm">
          {field.state.meta.errors[0].message}
        </Typography>
      )}
      {apiErrors[field.name as keyof ApiErrors] && (
        <Typography variant="plain" color="danger" level="body-sm">
          {apiErrors[field.name as keyof ApiErrors]}
        </Typography>
      )}
      <Typography level="body-xs" textColor="muted">
        {t("dob.ageHint", { maxYear })}
      </Typography>
    </Box>
  );
};
