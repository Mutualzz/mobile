import { useLatestRef } from "@hooks/useLatestRef";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import type { ColorLike } from "@mutualzz/ui-core";
import { Box, InputColor, type InputColorProps } from "@mutualzz/ui-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";

type ColorInputProps = Omit<
  InputColorProps,
  "onOpenPicker" | "defaultPickerOpen" | "type"
> & {
  pickerTitle?: string;
};

interface ColorPickerPageProps {
  initialValue: ColorLike;
  onChange: (color: ColorLike) => void;
  allowGradient?: boolean;
  showRandom?: boolean;
}

const ColorPickerPage = ({
  initialValue,
  onChange,
  allowGradient,
  showRandom,
}: ColorPickerPageProps) => {
  const [value, setValue] = useState(initialValue);

  return (
    <SheetPage>
      <Box p={3}>
        <InputColor
          value={value}
          onChange={(next) => {
            setValue(next);
            onChange(next);
          }}
          allowGradient={allowGradient}
          showRandom={showRandom}
          fullWidth
          defaultPickerOpen
        />
      </Box>
    </SheetPage>
  );
};

export const ColorInput = ({
  pickerTitle,
  value,
  defaultValue,
  onChange,
  allowGradient,
  showRandom,
  ...props
}: ColorInputProps) => {
  const { t } = useTranslation("common");
  const page = useSheetPage();
  const onChangeRef = useLatestRef(onChange);
  const [uncontrolledValue, setUncontrolledValue] = useState<
    ColorLike | undefined
  >(defaultValue);
  const currentValue = value ?? uncontrolledValue;

  const openPicker = () =>
    page.push(
      <ColorPickerPage
        initialValue={currentValue ?? "#000000"}
        onChange={(next) => {
          if (value == null) setUncontrolledValue(next);
          onChangeRef.current?.(next);
        }}
        allowGradient={allowGradient}
        showRandom={showRandom}
      />,
      {
        key: "color-picker",
        title: pickerTitle ?? t("markdown.color"),
        size: "tall",
      },
    );

  return (
    <InputColor
      {...props}
      value={currentValue}
      onChange={(next) => {
        if (value == null) setUncontrolledValue(next);
        onChange?.(next);
      }}
      allowGradient={allowGradient}
      showRandom={showRandom}
      onOpenPicker={openPicker}
    />
  );
};
