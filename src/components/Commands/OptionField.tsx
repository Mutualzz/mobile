import type { PickedFile } from "@components/MessageComponents/botModalAnswers";
import { ColorField } from "@components/MessageComponents/ColorField";
import { DateField } from "@components/MessageComponents/DateField";
import { EmojiField } from "@components/MessageComponents/EmojiField";
import { FieldShell } from "@components/MessageComponents/FieldShell";
import { FilePicker } from "@components/MessageComponents/FilePicker";
import {
  type APIApplicationCommandOption,
  ApplicationCommandOptionType,
  DatePickerStyle,
} from "@mutualzz/types";
import { InputDefault } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";
import { AutocompleteField } from "./AutocompleteField";
import { getDescription, getName } from "./commandNames";
import {
  getMaxLength,
  getMaxValues,
  hasAutocomplete,
  hasChoices,
  isNumeric,
  type OptionDraft,
  type OptionDrafts,
  type OptionProblem,
  readOption,
} from "./commandOptions";
import { OptionMenu } from "./OptionMenu";
import type { PickedCommand } from "./pickedCommand";

const NUMBER_KEYBOARD =
  Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric";

interface Props {
  channel: Channel;
  picked: PickedCommand;
  option: APIApplicationCommandOption;
  drafts: OptionDrafts;
  onChange: (draft: OptionDraft | undefined) => void;
}

const useProblemText = () => {
  const { t, i18n } = useTranslation("chat");

  return (problem: OptionProblem) => {
    switch (problem.key) {
      case "tooShort":
        return t("components.tooShort", { number: problem.value });
      case "minDate":
      case "maxDate":
        return t(
          problem.key === "minDate"
            ? "commands.problems.min"
            : "commands.problems.max",
          {
            value: dayjs(problem.date)
              .toDate()
              .toLocaleString(i18n.language, {
                dateStyle: "medium",
                timeStyle:
                  problem.style === DatePickerStyle.Date ? undefined : "short",
              }),
          },
        );
      default:
        return t(
          `commands.problems.${problem.key}`,
          "value" in problem ? { value: problem.value } : {},
        );
    }
  };
};

export const OptionField = ({
  channel,
  picked,
  option,
  drafts,
  onChange,
}: Props) => {
  const { t } = useTranslation("chat");
  const describeProblem = useProblemText();
  const draft = drafts[option.name];
  const label = getName(option);
  const maxValues = getMaxValues(option);
  const { problem } = readOption(option, draft);
  const isStillSearching = hasAutocomplete(option) && problem?.key === "number";

  const renderInput = (): ReactNode => {
    if (hasAutocomplete(option))
      return (
        <AutocompleteField
          channel={channel}
          picked={picked}
          option={option}
          label={label}
          drafts={drafts}
          onChange={onChange}
        />
      );

    switch (option.type) {
      case ApplicationCommandOptionType.Date:
        return (
          <DateField
            picker={option}
            value={draft?.value ?? ""}
            label={label}
            onChange={(value) => onChange({ value })}
          />
        );
      case ApplicationCommandOptionType.Color:
        return (
          <ColorField
            value={draft?.value ?? ""}
            label={label}
            onChange={(value) => onChange({ value })}
          />
        );
      case ApplicationCommandOptionType.Emoji:
        return (
          <EmojiField
            emoji={draft?.emoji ?? null}
            channel={channel}
            label={label}
            onPick={(emoji) => onChange({ emoji })}
          />
        );
      case ApplicationCommandOptionType.File:
        return (
          <FilePicker
            rule={option}
            files={draft?.files ?? []}
            maxValues={maxValues}
            chooseLabel={
              maxValues > 1
                ? t("components.chooseFiles", { number: maxValues })
                : t("commands.chooseFile")
            }
            onChange={(files: PickedFile[]) => onChange({ files })}
          />
        );
      case ApplicationCommandOptionType.String:
      case ApplicationCommandOptionType.Integer:
      case ApplicationCommandOptionType.Number:
        if (!hasChoices(option))
          return (
            <InputDefault
              fullWidth
              accessibilityLabel={label}
              keyboardType={isNumeric(option) ? NUMBER_KEYBOARD : "default"}
              maxLength={getMaxLength(option)}
              value={draft?.text ?? ""}
              onChangeText={(text) => onChange({ text })}
            />
          );
    }

    return (
      <OptionMenu
        option={option}
        space={channel.space}
        label={label}
        picked={draft?.picked ?? []}
        onPick={(suggestions) => onChange({ picked: suggestions })}
      />
    );
  };

  const canClear = !option.required && !!(draft?.value || draft?.emoji);

  return (
    <FieldShell
      field={{
        label,
        description: getDescription(option),
        required: option.required,
      }}
      problem={
        problem && problem.key !== "required" && !isStillSearching
          ? describeProblem(problem)
          : null
      }
      onClear={canClear ? () => onChange(undefined) : undefined}
    >
      {renderInput()}
    </FieldShell>
  );
};
