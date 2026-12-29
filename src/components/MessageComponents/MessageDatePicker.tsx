import { type APIDatePicker, DatePickerStyle } from "@mutualzz/types";
import { Box, Button } from "@mutualzz/ui-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DateField } from "./DateField";

interface Props {
  picker: APIDatePicker;
  isBusy: boolean;
  isPending: boolean;
  onPick: (value: string) => Promise<boolean>;
}

export const MessageDatePicker = ({
  picker,
  isBusy,
  isPending,
  onPick,
}: Props) => {
  const { t } = useTranslation("chat");
  const [value, setValue] = useState(picker.value ?? "");
  const [sentValue, setSentValue] = useState(picker.value ?? "");
  const placeholder =
    picker.placeholder ??
    t(
      picker.style === DatePickerStyle.Date
        ? "components.pickDate"
        : "components.pickTime",
    );

  const confirm = async () => {
    if (await onPick(value)) setSentValue(value);
  };

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={1.5}
      style={{ width: "100%" }}
    >
      <DateField
        picker={picker}
        value={value}
        label={placeholder}
        placeholder={placeholder}
        disabled={picker.disabled || isBusy}
        onChange={setValue}
      />
      <Button
        size="sm"
        color="primary"
        style={{ alignSelf: "center" }}
        loading={isPending}
        disabled={picker.disabled || isBusy || !value || value === sentValue}
        onPress={() => void confirm()}
      >
        {t("components.confirm")}
      </Button>
    </Box>
  );
};
