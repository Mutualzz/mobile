import { PickerField } from "@components/MessageComponents/PickerField";
import { PickListPage } from "@components/MessageComponents/PickListPage";
import { useSheetPage } from "@hooks/useSheet";
import {
  type APIApplicationCommandOption,
  ApplicationCommandOptionType,
} from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getMaxValues } from "./commandOptions";
import {
  type OptionSuggestion,
  useOptionSuggestions,
} from "./optionSuggestions";

interface PageProps {
  option: APIApplicationCommandOption;
  space: Space | null | undefined;
  picked: OptionSuggestion[];
  onPick: (picked: OptionSuggestion[]) => void;
}

const isBoolean = ({ type }: APIApplicationCommandOption) =>
  type === ApplicationCommandOptionType.Boolean;

const OptionMenuPage = observer(
  ({ option, space, picked, onPick }: PageProps) => {
    const [text, setText] = useState("");
    const suggestions = useOptionSuggestions(option, text, space);

    return (
      <PickListPage
        options={suggestions}
        search={text}
        onSearch={isBoolean(option) ? undefined : setText}
        minValues={1}
        maxValues={getMaxValues(option)}
        canBeEmpty={!option.required}
        picked={picked}
        onSubmit={onPick}
      />
    );
  },
);

interface Props extends PageProps {
  label: string;
}

export const OptionMenu = ({ label, ...pageProps }: Props) => {
  const { t } = useTranslation("chat");
  const page = useSheetPage();
  const { option, picked } = pageProps;

  return (
    <PickerField
      text={
        picked.map((suggestion) => suggestion.label).join(", ") ||
        t("components.placeholder")
      }
      label={label}
      icon={picked.length === 1 ? picked[0].icon : undefined}
      isFilled={picked.length > 0}
      onPress={() =>
        page.push(<OptionMenuPage {...pageProps} />, {
          key: "command-option-menu",
          title: label,
          size: isBoolean(option) ? "fit" : "tall",
        })
      }
    />
  );
};
