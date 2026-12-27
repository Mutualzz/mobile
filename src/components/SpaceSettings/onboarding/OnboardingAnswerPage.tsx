import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import {
  ONBOARDING_MAX_OPTION_CHANNELS,
  ONBOARDING_MAX_OPTION_ROLES,
} from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { observer } from "mobx-react-lite";
import { SmileyIcon, TrashIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  OnboardingItemPicker,
  onboardingChannelItems,
  onboardingRoleItems,
} from "./OnboardingItemPicker";
import {
  isOptionComplete,
  type OnboardingOptionDraft,
} from "./onboardingDraft";

const OPTION_TITLE_MAX = 50;
const OPTION_DESCRIPTION_MAX = 100;

const FieldLabel = ({
  label,
  description,
}: {
  label: string;
  description?: string;
}) => (
  <Box gap={0.25} px={1}>
    <Typography
      level="body-xs"
      weight={700}
      textColor="secondary"
      style={{ textTransform: "uppercase" }}
    >
      {label}
    </Typography>
    {description ? (
      <Typography level="body-xs" textColor="muted">
        {description}
      </Typography>
    ) : null}
  </Box>
);

interface Props {
  space: Space;
  initial: OnboardingOptionDraft;
  isNew: boolean;
  onSave: (option: OnboardingOptionDraft) => void;
  onDelete: () => void;
}

export const OnboardingAnswerPage = observer(
  ({ space, initial, isNew, onSave, onDelete }: Props) => {
    const page = useSheetPage();
    const openExpressionPicker = useExpressionPickerPage();
    const { t } = useTranslation(["space", "common"]);
    const [option, setOption] = useState(initial);
    const hasEmoji = !!option.emojiId || !!option.emojiUnicode;
    const complete = isOptionComplete(option);

    const update = (changes: Partial<OnboardingOptionDraft>) =>
      setOption((current) => ({ ...current, ...changes }));

    const pickEmoji = () =>
      openExpressionPicker(
        `onboarding-answer-emoji-${option.key}`,
        {
          onSelectEmoji: (emoji: PickerEmoji, skinTone: SkinTone) => {
            const unified =
              (skinTone && emoji.skinVariations?.[skinTone]?.unified) ||
              emoji.unified;
            update({ emojiId: null, emojiUnicode: unifiedToEmoji(unified) });
          },
          onSelectCustomEmoji: (expression: Expression) =>
            update({ emojiId: expression.id, emojiUnicode: null }),
          onSelectGif: () => undefined,
          onSelectSticker: () => undefined,
          customEmojiFilter: (expression) => expression.spaceId === space.id,
        },
        "emoji",
        { emojiOnly: true },
      );

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={t("common:save")}
            disabled={!complete}
            onPress={() => {
              onSave({
                ...option,
                title: option.title.trim(),
                description: option.description.trim(),
              });
              void page.close();
            }}
          />
        }
      >
        <SheetSections>
          <SheetField
            label={t("onboarding.answer.title")}
            autoFocus={isNew}
            value={option.title}
            maxLength={OPTION_TITLE_MAX}
            placeholder={t("onboarding.answer.titlePlaceholder")}
            onChangeText={(title) => update({ title })}
          />
          <SheetSection>
            <SheetRow
              label={t("onboarding.answer.emoji")}
              start={
                hasEmoji ? (
                  <ForumTagEmoji
                    emojiId={option.emojiId}
                    emojiName={option.emojiUnicode}
                    size={20}
                  />
                ) : undefined
              }
              icon={hasEmoji ? undefined : SmileyIcon}
              caret
              onPress={pickEmoji}
            />
            {hasEmoji ? (
              <SheetRow
                label={t("common:remove")}
                onPress={() => update({ emojiId: null, emojiUnicode: null })}
              />
            ) : null}
          </SheetSection>
          <SheetField
            label={t("onboarding.answer.description")}
            value={option.description}
            maxLength={OPTION_DESCRIPTION_MAX}
            placeholder={t("onboarding.answer.descriptionPlaceholder")}
            onChangeText={(description) => update({ description })}
          />
          <Box gap={1}>
            <FieldLabel
              label={t("onboarding.answer.channels")}
              description={t("onboarding.answer.channelsDescription")}
            />
            <OnboardingItemPicker
              pickerKey={`onboarding-answer-channels-${option.key}`}
              items={onboardingChannelItems(
                space,
                t("onboarding.answer.categoryHint"),
              )}
              selected={option.channelIds}
              max={ONBOARDING_MAX_OPTION_CHANNELS}
              addLabel={t("onboarding.answer.addChannel")}
              searchPlaceholder={t("onboarding.answer.searchChannels")}
              emptyLabel={t("onboarding.answer.noMatches")}
              onChange={(channelIds) => update({ channelIds })}
            />
          </Box>
          <Box gap={1}>
            <FieldLabel
              label={t("onboarding.answer.roles")}
              description={t("onboarding.answer.rolesDescription")}
            />
            <OnboardingItemPicker
              pickerKey={`onboarding-answer-roles-${option.key}`}
              items={onboardingRoleItems(space, {
                unsafe: t("onboarding.settings.roleUnsafe"),
                aboveYou: t("onboarding.settings.roleAboveYou"),
              })}
              selected={option.roleIds}
              max={ONBOARDING_MAX_OPTION_ROLES}
              addLabel={t("onboarding.answer.addRole")}
              searchPlaceholder={t("onboarding.answer.searchRoles")}
              emptyLabel={t("onboarding.answer.noMatches")}
              onChange={(roleIds) => update({ roleIds })}
            />
          </Box>
          {!complete && (
            <Box px={1}>
              <Typography level="body-xs" textColor="muted">
                {t("onboarding.answer.incomplete")}
              </Typography>
            </Box>
          )}
          {!isNew && (
            <SheetSection>
              <SheetRow
                label={t("onboarding.answer.delete")}
                icon={TrashIcon}
                danger
                onPress={() => {
                  onDelete();
                  void page.close();
                }}
              />
            </SheetSection>
          )}
        </SheetSections>
      </SheetPage>
    );
  },
);
