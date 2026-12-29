import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import {
  type APICheckboxGroupField,
  type APIModalField,
  type APIRadioField,
  type APITextField,
  ComponentType,
  ModalFieldStyle,
} from "@mutualzz/types";
import { InputDefault } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useTranslation } from "react-i18next";
import { BotModalFileField } from "./BotModalFileField";
import { findCountProblem, isTooShort } from "./botModalAnswers";
import { ColorField } from "./ColorField";
import { DateField } from "./DateField";
import { EmojiField } from "./EmojiField";
import { FieldLabel, type FieldProps, FieldShell } from "./FieldShell";
import { SelectMenu } from "./SelectMenu";

interface Props extends FieldProps<APIModalField> {
  channel: Channel | null | undefined;
}

const TextField = ({ field, answer, onChange }: FieldProps<APITextField>) => {
  const { t } = useTranslation("chat");
  const value = String(answer.value ?? "");

  return (
    <FieldShell
      field={field}
      problem={
        isTooShort(field, value)
          ? t("components.tooShort", { number: field.minLength })
          : null
      }
    >
      <InputDefault
        fullWidth
        multiline={field.style === ModalFieldStyle.Paragraph}
        accessibilityLabel={field.label}
        placeholder={field.placeholder}
        maxLength={field.maxLength}
        value={value}
        onChangeText={(text) => onChange({ value: text })}
      />
    </FieldShell>
  );
};

const RadioField = ({ field, answer, onChange }: FieldProps<APIRadioField>) => (
  <FieldShell
    field={field}
    onClear={!field.required && answer.value ? () => onChange({}) : undefined}
  >
    <SheetSection>
      {field.options.map((option) => (
        <SheetRow
          key={option.value}
          label={option.label}
          description={option.description}
          selectionRole="radio"
          checked={answer.value === option.value}
          onPress={() => onChange({ value: option.value })}
        />
      ))}
    </SheetSection>
  </FieldShell>
);

const CheckboxGroupField = ({
  field,
  answer,
  onChange,
}: FieldProps<APICheckboxGroupField>) => {
  const { t } = useTranslation("chat");
  const values = answer.values ?? [];

  const toggle = (toggled: string) =>
    onChange({
      values: values.includes(toggled)
        ? values.filter((value) => value !== toggled)
        : [...values, toggled],
    });

  return (
    <FieldShell field={field} problem={findCountProblem(field, values, t)}>
      <SheetSection>
        {field.options.map((option) => (
          <SheetRow
            key={option.value}
            label={option.label}
            description={option.description}
            selectionRole="checkbox"
            checked={values.includes(option.value)}
            onPress={() => toggle(option.value)}
          />
        ))}
      </SheetSection>
    </FieldShell>
  );
};

export const BotModalField = ({ field, answer, channel, onChange }: Props) => {
  switch (field.type) {
    case ComponentType.TextInput:
      return <TextField field={field} answer={answer} onChange={onChange} />;
    case ComponentType.RadioGroup:
      return <RadioField field={field} answer={answer} onChange={onChange} />;
    case ComponentType.CheckboxGroup:
      return (
        <CheckboxGroupField field={field} answer={answer} onChange={onChange} />
      );
    case ComponentType.Checkbox:
      return (
        <SheetSection>
          <SheetRow
            label={field.label}
            labelNode={<FieldLabel field={field} />}
            description={field.description}
            selectionRole="checkbox"
            checked={answer.value === true}
            onPress={() => onChange({ value: answer.value !== true })}
          />
        </SheetSection>
      );
    case ComponentType.ColorPicker:
      return (
        <FieldShell
          field={field}
          onClear={
            !field.required && answer.value ? () => onChange({}) : undefined
          }
        >
          <ColorField
            value={String(answer.value ?? "")}
            label={field.label}
            onChange={(value) => onChange({ value })}
          />
        </FieldShell>
      );
    case ComponentType.FileUpload:
      return (
        <BotModalFileField field={field} answer={answer} onChange={onChange} />
      );
    case ComponentType.DatePicker:
      return (
        <FieldShell
          field={field}
          onClear={
            !field.required && answer.value ? () => onChange({}) : undefined
          }
        >
          <DateField
            picker={field}
            value={String(answer.value ?? "")}
            label={field.label}
            onChange={(value) => onChange({ value })}
          />
        </FieldShell>
      );
    case ComponentType.EmojiPicker:
      return (
        <FieldShell
          field={field}
          onClear={
            !field.required && answer.emoji ? () => onChange({}) : undefined
          }
        >
          <EmojiField
            emoji={answer.emoji ?? null}
            channel={channel}
            placeholder={field.placeholder}
            label={field.label}
            onPick={(emoji) => onChange({ emoji })}
          />
        </FieldShell>
      );
    default:
      return (
        <FieldShell field={field}>
          <SelectMenu
            menu={field}
            space={channel?.space}
            label={field.label}
            canBeEmpty={!field.required}
            onPick={(values) => onChange({ values })}
          />
        </FieldShell>
      );
  }
};
