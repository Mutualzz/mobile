import { ProfileNameStylePage } from "@components/Profile/editor/ProfileNameStylePage";
import { SheetRow } from "@components/Sheet/SheetRow";
import type {
  ChangeRoleEditable,
  RoleEditable,
} from "@components/SpaceSettings/roleEditable";
import { useSheet } from "@hooks/useSheet";
import type { APIDisplayNameStyle } from "@mutualzz/types";
import {
  type ColorLike,
  extractColors,
  formatColor,
  isValidGradient,
} from "@mutualzz/ui-core";
import { useTranslation } from "react-i18next";

export const DEFAULT_ROLE_COLOR = "#99aab5";

interface Props {
  changes: RoleEditable;
  disabled: boolean;
  onChange: ChangeRoleEditable;
}

const solidColorOf = (color: string) => {
  if (!isValidGradient(color)) return color;
  const firstStop = extractColors(color as ColorLike)?.[0];
  return firstStop
    ? String(formatColor(firstStop, { format: "hex" }))
    : DEFAULT_ROLE_COLOR;
};

export const RoleNameStyleRow = ({ changes, disabled, onChange }: Props) => {
  const { t } = useTranslation("space");
  const { show } = useSheet();

  const value: APIDisplayNameStyle = {
    color: changes.gradient ?? changes.color,
    effect: changes.effect,
    effectColor: changes.effectColor,
  };

  const handleChange = (style: APIDisplayNameStyle | null) => {
    const color = style?.color ?? DEFAULT_ROLE_COLOR;
    const isGradient = isValidGradient(color);

    onChange({
      color: solidColorOf(color),
      gradient: isGradient ? color : null,
      effect: style?.effect ?? null,
      effectColor: style?.effectColor ?? null,
    });
  };

  const openNameStyle = () =>
    show(
      <ProfileNameStylePage
        value={value}
        onChange={handleChange}
        showFont={false}
      />,
      {
        key: "role-name-style",
        title: t("roles.display.nameStyle"),
      },
    );

  return (
    <SheetRow
      label={t("roles.display.nameStyle")}
      description={t("roles.display.nameStyleHint")}
      caret
      disabled={disabled}
      onPress={openNameStyle}
    />
  );
};
