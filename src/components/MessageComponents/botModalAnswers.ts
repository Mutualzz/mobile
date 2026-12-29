import {
  type APIComponentEmoji,
  type APIFileField,
  type APIModalAnswer,
  type APIModalField,
  type APITextField,
  ComponentType,
  modalFileField,
} from "@mutualzz/types";
import type { TFunction } from "i18next";

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

export const toFormFile = ({ uri, name, type }: PickedFile) =>
  ({ uri, name, type }) as unknown as Blob;

export interface FieldAnswer {
  value?: string | boolean;
  values?: string[];
  emoji?: APIComponentEmoji;
  files?: PickedFile[];
}

export type FieldAnswers = Record<string, FieldAnswer>;

const startingAnswer = (field: APIModalField): FieldAnswer => {
  if ("defaultValues" in field) return { values: field.defaultValues };
  if ("emoji" in field) return { emoji: field.emoji };
  return "value" in field ? { value: field.value } : {};
};

export const startingAnswers = (fields: APIModalField[]): FieldAnswers =>
  Object.fromEntries(
    fields.map((field) => [field.customId, startingAnswer(field)]),
  );

export const isTooShort = ({ minLength }: APITextField, value: string) =>
  value.trim() !== "" && value.length < minLength;

interface CountLimits {
  minValues: number;
  maxValues: number;
}

const isCountAllowed = (
  { minValues, maxValues }: CountLimits,
  picked: unknown[],
) => picked.length >= minValues && picked.length <= maxValues;

export const findCountProblem = (
  limits: CountLimits,
  picked: unknown[],
  t: TFunction<"chat">,
) => {
  if (picked.length === 0 || isCountAllowed(limits, picked)) return null;
  const { minValues, maxValues } = limits;
  return minValues === maxValues
    ? t("components.pickExactly", { number: maxValues })
    : t("components.pickBetween", { min: minValues, max: maxValues });
};

const isEmpty = ({ value, values, emoji, files }: FieldAnswer) =>
  !emoji &&
  !values?.length &&
  !files?.length &&
  (typeof value === "string" ? !value.trim() : !value);

export const isFieldReady = (field: APIModalField, answer: FieldAnswer) => {
  if (isEmpty(answer)) return !field.required;
  if (field.type === ComponentType.TextInput)
    return !isTooShort(field, String(answer.value));
  if ("maxValues" in field)
    return isCountAllowed(field, answer.files ?? answer.values ?? []);
  return true;
};

const MEDIA_KINDS = ["image", "video", "audio"] as const;

type MediaKind = (typeof MEDIA_KINDS)[number];

export const isMediaKind = (fileType: string): fileType is MediaKind =>
  MEDIA_KINDS.some((kind) => kind === fileType);

export type FileRule = Pick<APIFileField, "fileTypes">;

export const allowsMedia = ({ fileTypes }: FileRule) =>
  !fileTypes || fileTypes.includes("image") || fileTypes.includes("video");

export const pickerTypesFor = ({ fileTypes }: FileRule) =>
  fileTypes?.every(isMediaKind)
    ? fileTypes.map((fileType) => `${fileType}/*`)
    : "*/*";

export const isAllowedFile = (
  { fileTypes }: FileRule,
  { name, type }: PickedFile,
) => {
  const filename = name.toLowerCase();
  return (
    !fileTypes ||
    fileTypes.some((fileType) =>
      fileType.startsWith(".")
        ? filename.endsWith(fileType)
        : type.startsWith(`${fileType}/`) ||
          (fileType === "image" && filename.endsWith(".jxl")),
    )
  );
};

export const toSubmission = (
  fields: APIModalField[],
  answers: FieldAnswers,
): { values: APIModalAnswer[] } | FormData => {
  const values = fields.map(({ customId }): APIModalAnswer => {
    const { value, values: picked, emoji } = answers[customId];
    return {
      customId,
      value: emoji ? (emoji.id ?? emoji.name) : value,
      values: picked,
    };
  });
  if (!fields.some(({ customId }) => answers[customId].files?.length))
    return { values };

  const form = new FormData();
  form.append("values", JSON.stringify(values));
  fields.forEach(({ customId }, index) =>
    answers[customId].files?.forEach((file) =>
      form.append(modalFileField(index), toFormFile(file)),
    ),
  );
  return form;
};
