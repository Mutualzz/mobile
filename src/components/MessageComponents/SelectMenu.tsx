import { useSheetPage } from "@hooks/useSheet";
import { type APIMenuSettings, ComponentType } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PickerField } from "./PickerField";
import { SelectMenuPage } from "./SelectMenuPage";
import { findMenuOptions } from "./useMenuOptions";

interface Props {
  menu: APIMenuSettings;
  channel: Channel | null | undefined;
  label?: string;
  canBeEmpty?: boolean;
  disabled?: boolean;
  loading?: boolean;
  onPick: (values: string[]) => Promise<boolean> | void;
}

const hasSameValues = (first: string[], second: string[]) =>
  first.length === second.length &&
  first.every((value) => second.includes(value));

export const SelectMenu = observer(
  ({
    menu,
    channel,
    label,
    canBeEmpty = menu.minValues === 0,
    disabled,
    loading,
    onPick,
  }: Props) => {
    const { t } = useTranslation("chat");
    const page = useSheetPage();
    const [picked, setPicked] = useState(menu.defaultValues);
    const shown = findMenuOptions(menu, channel, picked);
    const placeholder = menu.placeholder ?? t("components.placeholder");
    const accessibleLabel = label ?? placeholder;

    const submit = async (values: string[]) => {
      if (hasSameValues(values, picked)) return;

      const previous = picked;
      setPicked(values);
      if ((await onPick(values)) === false) setPicked(previous);
    };

    const openMenu = () =>
      page.push(
        <SelectMenuPage
          menu={menu}
          channel={channel}
          picked={shown}
          canBeEmpty={canBeEmpty}
          onSubmit={(values) => void submit(values.map(({ id }) => id))}
        />,
        {
          key: "bot-select-menu",
          title: accessibleLabel,
          size: menu.type === ComponentType.StringMenu ? "fit" : "tall",
        },
      );

    return (
      <PickerField
        text={shown.map((option) => option.label).join(", ") || placeholder}
        label={accessibleLabel}
        icon={shown.length === 1 ? shown[0].icon : undefined}
        isFilled={shown.length > 0}
        isLoading={loading}
        disabled={disabled}
        onPress={openMenu}
      />
    );
  },
);
