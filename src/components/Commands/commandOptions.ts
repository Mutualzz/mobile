import type { PickedFile } from "@components/MessageComponents/botModalAnswers";
import {
  type APIApplicationCommandOption,
  type APIComponentEmoji,
  ApplicationCommandOptionType,
  type DatePickerStyle,
  type InteractionOptionValue,
} from "@mutualzz/types";
import { isDateInRange } from "@mutualzz/validators";
import type { OptionSuggestion } from "./optionSuggestions";

export type OptionValue = InteractionOptionValue | PickedFile;

export interface OptionDraft {
  text?: string;
  picked?: OptionSuggestion[];
  value?: string;
  emoji?: APIComponentEmoji;
  files?: PickedFile[];
}

export type OptionDrafts = Record<string, OptionDraft | undefined>;

export type OptionProblem =
  | { key: "required" | "number" | "wholeNumber" }
  | { key: "min" | "max" | "tooShort"; value: number }
  | { key: "minDate" | "maxDate"; date: string; style: DatePickerStyle };

export interface OptionResult {
  value?: OptionValue | OptionValue[];
  problem?: OptionProblem;
}

const MAX_OPTION_LENGTH = 2000;

export const isPickedFile = (value: OptionValue): value is PickedFile =>
  typeof value === "object";

export const getMaxLength = (option: APIApplicationCommandOption) =>
  ("maxLength" in option && option.maxLength) || MAX_OPTION_LENGTH;

export const getMaxValues = (option: APIApplicationCommandOption) =>
  ("maxValues" in option && option.maxValues) || 1;

export const isNumeric = ({ type }: APIApplicationCommandOption) =>
  type === ApplicationCommandOptionType.Integer ||
  type === ApplicationCommandOptionType.Number;

export const hasAutocomplete = (option: APIApplicationCommandOption) =>
  "autocomplete" in option && !!option.autocomplete;

export const hasChoices = (option: APIApplicationCommandOption) =>
  "choices" in option && !!option.choices;

const readNumber = (
  option: APIApplicationCommandOption,
  text: string,
): OptionResult => {
  const value = Number(text);
  if (!Number.isFinite(value)) return { problem: { key: "number" } };
  if (
    option.type === ApplicationCommandOptionType.Integer &&
    !Number.isSafeInteger(value)
  )
    return { problem: { key: "wholeNumber" } };

  const { minValue, maxValue } = option as {
    minValue?: number;
    maxValue?: number;
  };
  if (minValue !== undefined && value < minValue)
    return { problem: { key: "min", value: minValue } };
  if (maxValue !== undefined && value > maxValue)
    return { problem: { key: "max", value: maxValue } };
  return { value };
};

const readText = (
  option: APIApplicationCommandOption,
  text: string,
): OptionResult => {
  if (isNumeric(option)) return readNumber(option, text);

  const minLength = "minLength" in option ? option.minLength : undefined;
  return minLength !== undefined && text.length < minLength
    ? { problem: { key: "tooShort", value: minLength } }
    : { value: text };
};

const findRangeProblem = (
  option: APIApplicationCommandOption,
  value: string,
): OptionProblem | undefined => {
  if (option.type !== ApplicationCommandOptionType.Date) return undefined;

  const { min, max, style } = option;
  if (min && !isDateInRange({ min }, value))
    return { key: "minDate", date: min, style };
  if (max && !isDateInRange({ max }, value))
    return { key: "maxDate", date: max, style };
  return undefined;
};

export const readOption = (
  option: APIApplicationCommandOption,
  draft: OptionDraft = {},
): OptionResult => {
  const { value, emoji, files = [], picked = [] } = draft;
  const listed: OptionValue[] = [
    ...files,
    ...picked.flatMap((suggestion) => suggestion.value ?? []),
  ];
  if (listed.length > 0)
    return { value: getMaxValues(option) > 1 ? listed : listed[0] };
  if (emoji) return { value: emoji.id ?? emoji.name };
  if (value) {
    const problem = findRangeProblem(option, value);
    return problem ? { problem } : { value };
  }

  const text = draft.text?.trim();
  if (text) return readText(option, text);
  return option.required ? { problem: { key: "required" } } : {};
};
