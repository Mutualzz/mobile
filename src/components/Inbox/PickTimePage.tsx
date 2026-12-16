import {
  DatePickerPage,
  TimePickerPage,
} from "@components/DateTimePickerPages";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import {
  isValidCustomReminder,
  type MessageSchedulePreset,
} from "@mutualzz/client";
import { Typography } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import type { TFunction } from "i18next";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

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

const PickTimeCustomPage = ({ options }: { options: PickTimeOptions }) => {
  const page = useSheetPage();
  const { t } = useTranslation("chat");
  const [selected, setSelected] = useState(
    () => options.initial ?? new Date(Date.now() + HOUR_MS),
  );
  const [saving, setSaving] = useState(false);
  const isValid = isValidCustomReminder(selected);
  const now = new Date();

  const openDatePicker = () =>
    page.push(
      <DatePickerPage value={selected} onChange={setSelected} min={now} />,
      {
        key: `${options.key}-date`,
        title: t("composer.timestamp.date"),
        size: "tall",
      },
    );

  const openTimePicker = () =>
    page.push(
      <TimePickerPage value={selected} onChange={setSelected} min={now} />,
      {
        key: `${options.key}-time`,
        title: t("composer.timestamp.time"),
        size: "tall",
      },
    );

  const confirm = async () => {
    setSaving(true);
    const succeeded = await options.onConfirm(selected);
    setSaving(false);
    if (succeeded) await page.close();
  };

  const valueText = (text: string) => (
    <Typography level="body-sm" textColor="muted">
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
            end={valueText(dayjs(selected).format("ddd, MMM D, YYYY"))}
            caret
            onPress={openDatePicker}
          />
          <SheetRow
            label={t("composer.timestamp.time")}
            disabled={saving}
            end={valueText(dayjs(selected).format("h:mm A"))}
            caret
            onPress={openTimePicker}
          />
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
  hint: {
    paddingHorizontal: 4,
  },
});
