import { IconButton } from "@components/IconButton";
import { OnboardingAnswerTile } from "@components/SpaceOnboarding/OnboardingAnswerTile";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { useSheet } from "@hooks/useSheet";
import { ONBOARDING_MAX_OPTIONS } from "@mutualzz/types";
import {
  Box,
  Checkbox,
  InputDefault,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import {
  CaretDownIcon,
  CaretUpIcon,
  DotsSixVerticalIcon,
  PlusCircleIcon,
  TrashIcon,
} from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import Sortable from "react-native-sortables";
import { OnboardingAnswerPage } from "./OnboardingAnswerPage";
import {
  emptyOption,
  isPromptComplete,
  type OnboardingOptionDraft,
  type OnboardingPromptDraft,
} from "./onboardingDraft";

const PROMPT_TITLE_MAX = 100;

interface Props {
  space: Space;
  prompt: OnboardingPromptDraft;
  number: number;
  onChange: (prompt: OnboardingPromptDraft) => void;
  onDelete: () => void;
}

export const OnboardingQuestionCard = observer(
  ({ space, prompt, number, onChange, onDelete }: Props) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const { show } = useSheet();
    const [collapsed, setCollapsed] = useState(false);

    const update = (changes: Partial<OnboardingPromptDraft>) =>
      onChange({ ...prompt, ...changes });

    const saveOption = (option: OnboardingOptionDraft) =>
      update({
        options: prompt.options.some((item) => item.key === option.key)
          ? prompt.options.map((item) =>
              item.key === option.key ? option : item,
            )
          : [...prompt.options, option],
      });

    const openAnswer = (option: OnboardingOptionDraft, isNew: boolean) =>
      show(
        <OnboardingAnswerPage
          space={space}
          initial={option}
          isNew={isNew}
          onSave={saveOption}
          onDelete={() =>
            update({
              options: prompt.options.filter((item) => item.key !== option.key),
            })
          }
        />,
        {
          key: `onboarding-answer-${option.key}`,
          title: isNew
            ? t("onboarding.answer.addTitle")
            : t("onboarding.answer.editTitle"),
          size: "large",
        },
      );

    const touched = prompt.title.trim().length > 0 || prompt.options.length > 0;
    const toggleLabel = collapsed
      ? t("onboarding.question.expand")
      : t("onboarding.question.collapse");
    const mutedColor = theme.typography.colors.muted;

    return (
      <SettingsCard gap={12}>
        <Box flexDirection="row" alignItems="center" gap={1}>
          <Sortable.Handle>
            <Box
              py={1}
              pr={0.5}
              accessibilityLabel={t("onboarding.question.reorder")}
            >
              <DotsSixVerticalIcon size={18} color={mutedColor} />
            </Box>
          </Sortable.Handle>
          <Box style={{ flex: 1, minWidth: 0 }}>
            <Typography level="body-md" weight={600} numberOfLines={1}>
              {collapsed && prompt.title.trim()
                ? `${t("onboarding.question.number", { number })} · ${prompt.title}`
                : t("onboarding.question.number", { number })}
            </Typography>
          </Box>
          <IconButton
            size="sm"
            variant="plain"
            color="danger"
            accessibilityLabel={t("onboarding.question.delete")}
            onPress={onDelete}
          >
            <TrashIcon size={18} weight="fill" color={theme.colors.danger} />
          </IconButton>
          <IconButton
            size="sm"
            variant="plain"
            color="neutral"
            accessibilityLabel={toggleLabel}
            accessibilityState={{ expanded: !collapsed }}
            onPress={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <CaretDownIcon size={18} weight="bold" color={mutedColor} />
            ) : (
              <CaretUpIcon size={18} weight="bold" color={mutedColor} />
            )}
          </IconButton>
        </Box>

        {!collapsed && (
          <>
            <InputDefault
              fullWidth
              value={prompt.title}
              maxLength={PROMPT_TITLE_MAX}
              placeholder={t("onboarding.question.titlePlaceholder")}
              accessibilityLabel={t("onboarding.question.title")}
              onChangeText={(title) => update({ title })}
            />

            <Typography level="body-sm" weight={600}>
              {t("onboarding.question.availableAnswers", {
                current: prompt.options.length,
                max: ONBOARDING_MAX_OPTIONS,
              })}
            </Typography>

            <Box gap={1}>
              {prompt.options.map((option) => (
                <OnboardingAnswerTile
                  key={option.key}
                  emojiId={option.emojiId}
                  emojiUnicode={option.emojiUnicode}
                  title={option.title}
                  description={option.description || undefined}
                  onPress={() => openAnswer(option, false)}
                />
              ))}
              {prompt.options.length < ONBOARDING_MAX_OPTIONS && (
                <OnboardingAnswerTile
                  dashed
                  icon={
                    <PlusCircleIcon
                      size={24}
                      weight="fill"
                      color={theme.typography.colors.secondary}
                    />
                  }
                  title={t("onboarding.question.addAnswer")}
                  onPress={() => openAnswer(emptyOption(), true)}
                />
              )}
            </Box>

            <Box flexDirection="row" flexWrap="wrap" gap={3} rowGap={1.5}>
              <Checkbox
                size="sm"
                label={t("onboarding.question.allowMultiple")}
                checked={!prompt.singleSelect}
                onChange={() => update({ singleSelect: !prompt.singleSelect })}
              />
              {prompt.inOnboarding && (
                <Checkbox
                  size="sm"
                  label={t("onboarding.question.required")}
                  checked={prompt.required}
                  onChange={() => update({ required: !prompt.required })}
                />
              )}
            </Box>
          </>
        )}

        {touched && !isPromptComplete(prompt) && (
          <Typography level="body-xs" color="danger" variant="plain">
            {t("onboarding.question.incomplete")}
          </Typography>
        )}
      </SettingsCard>
    );
  },
);
