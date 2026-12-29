import type { OptionSuggestion } from "@components/Commands/optionSuggestions";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { MagnifyingGlassIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  options: OptionSuggestion[];
  search: string;
  onSearch?: (text: string) => void;
  minValues: number;
  maxValues: number;
  canBeEmpty: boolean;
  picked: OptionSuggestion[];
  onSubmit: (picked: OptionSuggestion[]) => void;
}

export const PickListPage = ({
  options,
  search,
  onSearch,
  minValues,
  maxValues,
  canBeEmpty,
  picked,
  onSubmit,
}: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const page = useSheetPage();
  const [draft, setDraft] = useState(picked);
  const isMultiple = maxValues > 1;
  const isEnough = draft.length === 0 ? canBeEmpty : draft.length >= minValues;

  const isInDraft = ({ id }: OptionSuggestion) =>
    draft.some((entry) => entry.id === id);

  const submit = (values: OptionSuggestion[]) => {
    page.pop();
    onSubmit(values);
  };

  const pickOption = (option: OptionSuggestion) => {
    const isPicked = isInDraft(option);

    if (!isMultiple) submit(isPicked && canBeEmpty ? [] : [option]);
    else if (isPicked) setDraft(draft.filter(({ id }) => id !== option.id));
    else if (draft.length < maxValues) setDraft([...draft, option]);
  };

  return (
    <SheetPage
      footer={
        isMultiple ? (
          <SheetFooter
            label={t("components.confirm")}
            disabled={!isEnough}
            onPress={() => submit(draft)}
          />
        ) : undefined
      }
    >
      <Box gap={3}>
        {onSearch && (
          <InputDefault
            fullWidth
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel={t("components.search")}
            placeholder={t("components.search")}
            startDecorator={
              <MagnifyingGlassIcon color={theme.typography.colors.muted} />
            }
            value={search}
            onChangeText={onSearch}
          />
        )}
        {isMultiple && (
          <Typography level="body-sm" textColor="muted">
            {minValues === maxValues
              ? t("components.pickExactly", { number: maxValues })
              : t("components.pickBetween", {
                  min: minValues,
                  max: maxValues,
                })}
          </Typography>
        )}
        <SheetSection>
          {options.map((option) => (
            <SheetRow
              key={option.id}
              label={option.label}
              labelNode={
                option.color ? (
                  <Typography style={{ color: option.color }}>
                    {option.label}
                  </Typography>
                ) : undefined
              }
              description={option.detail}
              start={option.icon}
              selectionRole={isMultiple ? "checkbox" : "radio"}
              checked={isInDraft(option)}
              onPress={() => pickOption(option)}
            />
          ))}
        </SheetSection>
        {options.length === 0 && (
          <Typography
            level="body-sm"
            textColor="muted"
            style={{ textAlign: "center" }}
          >
            {t("components.empty")}
          </Typography>
        )}
      </Box>
    </SheetPage>
  );
};
