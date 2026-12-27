import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { SettingsSelectRow } from "@components/UserSettings/SettingsField";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import {
  type APIOnboardingPrompt,
  OnboardingPromptType,
} from "@mutualzz/types";
import { Box } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { OnboardingAnswerTile } from "./OnboardingAnswerTile";

type AnswerOption = Pick<
  APIOnboardingPrompt["options"][number],
  "title" | "description" | "emojiUnicode" | "emojiId"
> & { key: string };

interface Props {
  prompt: Pick<APIOnboardingPrompt, "type" | "title" | "singleSelect"> & {
    options: AnswerOption[];
  };
  selected: string[];
  disabled?: boolean;
  columns?: number;
  onChange: (selected: string[]) => void;
}

const toggleAnswer = (
  selected: string[],
  key: string,
  singleSelect: boolean,
) => {
  if (singleSelect) return selected.includes(key) ? [] : [key];
  return selected.includes(key)
    ? selected.filter((selectedKey) => selectedKey !== key)
    : [...selected, key];
};

const DropdownAnswersPage = observer(
  ({
    options,
    initialSelected,
    singleSelect,
    onChange,
  }: {
    options: AnswerOption[];
    initialSelected: string[];
    singleSelect: boolean;
    onChange: (selected: string[]) => void;
  }) => {
    const page = useSheetPage();
    const [selected, setSelected] = useState(initialSelected);

    return (
      <SheetPage>
        <Box pb={1}>
          <SheetSection>
            {options.map((option) => (
              <SheetRow
                key={option.key}
                label={option.title}
                description={option.description || undefined}
                selectionRole={singleSelect ? "radio" : "checkbox"}
                checked={selected.includes(option.key)}
                onPress={() => {
                  const next = toggleAnswer(selected, option.key, singleSelect);
                  setSelected(next);
                  onChange(next);
                  if (singleSelect) void page.close();
                }}
              />
            ))}
          </SheetSection>
        </Box>
      </SheetPage>
    );
  },
);

export const OnboardingPromptAnswers = ({
  prompt,
  selected,
  disabled,
  columns = 1,
  onChange,
}: Props) => {
  const { t } = useTranslation("space");
  const { show } = useSheet();

  if (prompt.type === OnboardingPromptType.Dropdown) {
    const selectedTitles = prompt.options
      .filter((option) => selected.includes(option.key))
      .map((option) => option.title);
    return (
      <SettingsCard>
        <SettingsSelectRow
          title={prompt.title}
          value={
            selectedTitles.length > 0
              ? selectedTitles.join(", ")
              : t("onboarding.flow.dropdownPlaceholder")
          }
          disabled={disabled}
          onPress={() =>
            show(
              <DropdownAnswersPage
                options={prompt.options}
                initialSelected={selected}
                singleSelect={prompt.singleSelect}
                onChange={onChange}
              />,
              { key: "onboarding-dropdown", title: prompt.title },
            )
          }
        />
      </SettingsCard>
    );
  }

  const rows: AnswerOption[][] = [];
  for (let i = 0; i < prompt.options.length; i += columns)
    rows.push(prompt.options.slice(i, i + columns));

  return (
    <Box
      gap={1.5}
      accessibilityRole={prompt.singleSelect ? "radiogroup" : undefined}
      accessibilityLabel={prompt.title}
    >
      {rows.map((row, rowIndex) => (
        <Box key={rowIndex} flexDirection="row" gap={1.5}>
          {row.map((option) => (
            <Box key={option.key} style={{ flex: 1, minWidth: 0 }}>
              <OnboardingAnswerTile
                role={prompt.singleSelect ? "radio" : "checkbox"}
                selected={selected.includes(option.key)}
                disabled={disabled}
                emojiId={option.emojiId}
                emojiUnicode={option.emojiUnicode}
                title={option.title}
                description={option.description || undefined}
                onPress={() =>
                  onChange(
                    toggleAnswer(selected, option.key, prompt.singleSelect),
                  )
                }
              />
            </Box>
          ))}
          {row.length < columns
            ? Array.from({ length: columns - row.length }, (_, index) => (
                <Box key={`empty-${index}`} style={{ flex: 1 }} />
              ))
            : null}
        </Box>
      ))}
    </Box>
  );
};
