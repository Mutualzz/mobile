import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import {
  isValidCustomReminder,
  type MessageSchedulePreset,
} from "@mutualzz/client";
import {
  Calendar,
  TimePicker,
  Typography,
  type WeekdayIndex,
} from "@mutualzz/ui-native";
import dayjs from "dayjs";
import { useCalendars } from "expo-localization";
import type { TFunction } from "i18next";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const HOUR_MS = 60 * 60 * 1000;

export interface TimePreset {
  key: string;
  label: string;
  resolve: () => Date;
  value?: "time" | "date" | null;
}

export interface PickTimeOptions {
  key: string;
  title: string;
  presets: TimePreset[];
  customLabel: string;
  customTitle: string;
  customHint?: string;
  confirmLabel: string;
  initial?: Date;
  removeLabel?: string;
  onConfirm: (time: Date) => Promise<boolean>;
  onRemove?: () => void;
}

export const schedulePresetLabel = (
  translate: TFunction,
  preset: MessageSchedulePreset,
  time: Date,
) => {
  const formattedTime = dayjs(time).format("h:mma");
  if (preset === "nextMonday")
    return translate("chat:scheduledMessages.dayAt", {
      day: dayjs(time).format("dddd"),
      time: formattedTime,
    });
  return translate("chat:scheduledMessages.tomorrowAt", {
    time: formattedTime,
  });
};

function presetValueText(preset: TimePreset) {
  if (!preset.value) return null;
  const time = dayjs(preset.resolve());
  if (preset.value === "date") return time.format("ddd, MMM D");
  return time.isSame(dayjs(), "day")
    ? time.format("h:mm A")
    : time.format("ddd h:mm A");
}

const PickTimeRootPage = ({ options }: { options: PickTimeOptions }) => {
  const page = useSheetPage();
  const [saving, setSaving] = useState(false);

  const confirm = async (time: Date) => {
    setSaving(true);
    const succeeded = await options.onConfirm(time);
    setSaving(false);
    if (succeeded) await page.close();
  };

  const openCustom = () =>
    page.push(<PickTimeCustomPage options={options} />, {
      key: `${options.key}-custom`,
      title: options.customTitle,
    });

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {options.presets.map((preset) => {
            const valueText = presetValueText(preset);
            return (
              <SheetRow
                key={preset.key}
                label={preset.label}
                disabled={saving}
                end={
                  valueText ? (
                    <Typography level="body-sm" textColor="muted">
                      {valueText}
                    </Typography>
                  ) : undefined
                }
                onPress={() => void confirm(preset.resolve())}
              />
            );
          })}
        </SheetSection>
        <SheetSection>
          <SheetRow
            label={options.customLabel}
            caret
            disabled={saving}
            onPress={openCustom}
          />
        </SheetSection>
        {options.onRemove ? (
          <SheetSection>
            <SheetRow
              label={options.removeLabel ?? ""}
              danger
              disabled={saving}
              onPress={() => {
                options.onRemove?.();
                void page.close();
              }}
            />
          </SheetSection>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
};

type CustomPicker = "date" | "time";

const PickTimeCustomPage = ({ options }: { options: PickTimeOptions }) => {
  const page = useSheetPage();
  const { t, i18n } = useTranslation("chat");
  const [deviceCalendar] = useCalendars();
  const [selected, setSelected] = useState(
    () => options.initial ?? new Date(Date.now() + HOUR_MS),
  );
  const [openPicker, setOpenPicker] = useState<CustomPicker | null>(null);
  const [saving, setSaving] = useState(false);
  const isValid = isValidCustomReminder(selected);
  const now = new Date();

  const hourCycle =
    deviceCalendar?.uses24hourClock == null
      ? undefined
      : deviceCalendar.uses24hourClock
        ? "h23"
        : "h12";
  const weekStartsOn = deviceCalendar?.firstWeekday
    ? (((deviceCalendar.firstWeekday - 1) % 7) as WeekdayIndex)
    : undefined;

  const togglePicker = (picker: CustomPicker) =>
    setOpenPicker((current) => (current === picker ? null : picker));

  const confirm = async () => {
    setSaving(true);
    const succeeded = await options.onConfirm(selected);
    setSaving(false);
    if (succeeded) await page.close();
  };

  const valueText = (text: string, picker: CustomPicker) => (
    <Typography
      level="body-sm"
      textColor={openPicker === picker ? "primary" : "muted"}
    >
      {text}
    </Typography>
  );

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={options.confirmLabel}
          disabled={!isValid}
          pending={saving}
          onPress={() => void confirm()}
        />
      }
    >
      <SheetSections>
        <SheetSection>
          <SheetRow
            label={t("composer.timestamp.date")}
            disabled={saving}
            end={valueText(dayjs(selected).format("ddd, MMM D, YYYY"), "date")}
            onPress={() => togglePicker("date")}
          />
          {openPicker === "date" ? (
            <View style={styles.picker}>
              <Calendar
                value={selected}
                onChange={setSelected}
                min={now}
                locale={i18n.language}
                weekStartsOn={weekStartsOn}
              />
            </View>
          ) : null}
          <SheetRow
            label={t("composer.timestamp.time")}
            disabled={saving}
            end={valueText(dayjs(selected).format("h:mm A"), "time")}
            onPress={() => togglePicker("time")}
          />
          {openPicker === "time" ? (
            <View style={styles.picker}>
              <TimePicker
                value={selected}
                onChange={setSelected}
                min={now}
                locale={i18n.language}
                hourCycle={hourCycle}
              />
            </View>
          ) : null}
        </SheetSection>
        {!isValid && options.customHint ? (
          <Typography level="body-xs" textColor="muted" style={styles.hint}>
            {options.customHint}
          </Typography>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
};

export function usePickTimePage() {
  const { push } = useSheetPage();

  return useCallback(
    (options: PickTimeOptions) => {
      push(<PickTimeRootPage options={options} />, {
        key: options.key,
        title: options.title,
      });
    },
    [push],
  );
}

const styles = StyleSheet.create({
  picker: {
    padding: 12,
  },
  hint: {
    paddingHorizontal: 4,
  },
});
