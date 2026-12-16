import { useSheetPage } from "@hooks/useSheet";
import { DateTimePickerPage } from "@components/DateTimePickerPages";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { CaretRightIcon } from "phosphor-react-native";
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
  const { t } = useTranslation("chat");
  const page = useSheetPage();

  const openPicker = () =>
    page.push(
      <DateTimePickerPage value={value} onChange={onChange} min={min} />,
      {
        key: "date-time-picker",
        title: t("composer.timestamp.dateTime"),
        size: "tall",
      },
    );

  return (
    <Pressable
      disabled={disabled}
      onPress={openPicker}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => ({
        borderRadius: 8,
        borderWidth: 1,
        borderColor: `${theme.typography.colors.muted}40`,
        backgroundColor: pressed ? theme.colors.surface : "transparent",
      })}
    >
      <Box
        p={2.5}
        gap={2}
        style={{ flexDirection: "row", alignItems: "center" }}
      >
        <Typography level="body-sm" style={{ flex: 1 }}>
          {text}
        </Typography>
        <CaretRightIcon size={16} color={theme.typography.colors.muted} />
      </Box>
    </Pressable>
  );
};
