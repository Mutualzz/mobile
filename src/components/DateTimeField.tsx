import {
  Box,
  Calendar,
  TimePicker,
  Typography,
  useTheme,
  type WeekdayIndex,
} from "@mutualzz/ui-native";
import { useCalendars } from "expo-localization";
import { CaretDownIcon, CaretUpIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

interface Props {
  value: Date;
  text: string;
  onChange: (date: Date) => void;
  min?: Date;
  disabled?: boolean;
}

export const DateTimeField = ({
  value,
  text,
  onChange,
  min,
  disabled,
}: Props) => {
  const { theme } = useTheme();
  const { i18n } = useTranslation();
  const [deviceCalendar] = useCalendars();
  const [expanded, setExpanded] = useState(false);

  const hourCycle =
    deviceCalendar?.uses24hourClock == null
      ? undefined
      : deviceCalendar.uses24hourClock
        ? "h23"
        : "h12";
  const weekStartsOn = deviceCalendar?.firstWeekday
    ? (((deviceCalendar.firstWeekday - 1) % 7) as WeekdayIndex)
    : undefined;
  const CaretIcon = expanded ? CaretUpIcon : CaretDownIcon;

  return (
    <Box style={{ gap: 12 }}>
      <Pressable
        disabled={disabled}
        onPress={() => setExpanded((previous) => !previous)}
        accessibilityRole="button"
        accessibilityState={{ expanded, disabled }}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: 10,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: `${theme.typography.colors.muted}40`,
          backgroundColor: pressed ? theme.colors.surface : "transparent",
        })}
      >
        <Typography level="body-sm" style={{ flex: 1 }}>
          {text}
        </Typography>
        <CaretIcon size={16} color={theme.typography.colors.muted} />
      </Pressable>
      {expanded && (
        <Box style={{ gap: 16 }}>
          <Calendar
            value={value}
            onChange={onChange}
            min={min}
            locale={i18n.language}
            weekStartsOn={weekStartsOn}
          />
          <TimePicker
            value={value}
            onChange={onChange}
            min={min}
            locale={i18n.language}
            hourCycle={hourCycle}
          />
        </Box>
      )}
    </Box>
  );
};
