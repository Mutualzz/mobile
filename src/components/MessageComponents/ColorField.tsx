import { ColorInput } from "@components/ColorInput";
import { type ColorLike, colorLikeToHex } from "@mutualzz/ui-core";
import { Button } from "@mutualzz/ui-native";
import { PaletteIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

const FIRST_COLOR = "#5865f2";

interface Props {
  value: string;
  label: string;
  onChange: (value: string) => void;
}

export const ColorField = ({ value, label, onChange }: Props) => {
  const { t } = useTranslation("chat");

  return value ? (
    <ColorInput
      fullWidth
      pickerTitle={label}
      accessibilityLabel={label}
      value={value as ColorLike}
      onChange={(color) => {
        const hexColor = colorLikeToHex(color)?.slice(0, 7).toLowerCase();
        if (hexColor) onChange(hexColor);
      }}
    />
  ) : (
    <Button
      size="sm"
      variant="outlined"
      color="neutral"
      startDecorator={<PaletteIcon weight="fill" />}
      onPress={() => onChange(FIRST_COLOR)}
    >
      {t("components.pickColor")}
    </Button>
  );
};
