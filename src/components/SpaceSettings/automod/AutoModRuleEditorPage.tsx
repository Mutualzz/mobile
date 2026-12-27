import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import {
  OnboardingItemPicker,
  onboardingChannelItems,
  onboardingRoleItems,
} from "@components/SpaceSettings/onboarding/OnboardingItemPicker";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { AUTOMOD_TIMEOUT_OPTIONS, formatRestError } from "@mutualzz/client";
import {
  type APIAutoModRule,
  AUTOMOD_ALLOWED_ACTIONS,
  AUTOMOD_CUSTOM_MESSAGE_MAX_LENGTH,
  AUTOMOD_EXEMPT_CHANNELS_MAX,
  AUTOMOD_EXEMPT_ROLES_MAX,
  AUTOMOD_KEYWORD_MAX_COUNT,
  AUTOMOD_MENTION_LIMIT_MAX,
  AUTOMOD_REGEX_MAX_COUNT,
  AUTOMOD_RULE_NAME_MAX_LENGTH,
  AUTOMOD_SPAM_THRESHOLDS,
  AutoModActionType,
  AutoModKeywordPreset,
  AutoModTriggerType,
  ChannelType,
} from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import {
  automodRuleIssues,
  createAutoModRuleSchema,
} from "@mutualzz/validators";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { TrashIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AUTOMOD_RULES_QUERY_KEY,
  type AutoModRuleDraft,
  draftActions,
  draftFromRule,
  draftMetadata,
  PRESET_KEYS,
  SPAM_CHECK_KEYS,
  splitKeywords,
  splitLines,
  TRIGGER_TYPE_KEYS,
} from "./automod.utils";

const PRESETS = [
  AutoModKeywordPreset.Profanity,
  AutoModKeywordPreset.SexualContent,
  AutoModKeywordPreset.Slurs,
];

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

const CountCaption = ({ count, max }: { count: number; max: number }) => {
  const { t } = useTranslation("space");
  return (
    <Box px={1}>
      <Typography
        level="body-xs"
        textColor={count > max ? undefined : "muted"}
        color={count > max ? "danger" : undefined}
        variant={count > max ? "plain" : undefined}
      >
        {t("automod.editor.count", { count, max })}
      </Typography>
    </Box>
  );
};

interface ChoicePageProps {
  options: { value: string; label: string; channelId?: string }[];
  selected: string | null;
  spaceId: string;
  onPick: (value: string) => void;
}

const AutoModChoicePage = ({
  options,
  selected,
  spaceId,
  onPick,
}: ChoicePageProps) => {
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const channels = useAppStore().channels;

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {options.length === 0 ? (
            <Box px={1} py={1.5}>
              <Typography level="body-sm" textColor="muted">
                {t("automod.editor.noMatches")}
              </Typography>
            </Box>
          ) : (
            options.map((option) => {
              const channel = option.channelId
                ? channels.get(option.channelId)
                : undefined;
              return (
                <SheetRow
                  key={option.value}
                  label={option.label}
                  labelNode={
                    channel ? (
                      <ChannelName
                        name={channel.name}
                        spaceId={spaceId}
                        level="body-md"
                      />
                    ) : undefined
                  }
                  start={
                    channel ? (
                      <ChannelInlineIcon channel={channel} size={18} />
                    ) : undefined
                  }
                  checked={selected === option.value}
                  selectionRole="radio"
                  onPress={() => {
                    onPick(option.value);
                    page.pop();
                  }}
                />
              );
            })
          )}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

interface Props {
  space: Space;
  triggerType: AutoModTriggerType;
  rule: APIAutoModRule | null;
}

export const AutoModRuleEditorPage = observer(
  ({ space, triggerType, rule }: Props) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { t } = useTranslation(["space", "common"]);
    const queryClient = useQueryClient();
    const confirmDelete = useConfirmDelete();
    const typeKey = TRIGGER_TYPE_KEYS[triggerType];
    const [draft, setDraft] = useState<AutoModRuleDraft>(() =>
      draftFromRule(rule, t(`automod.types.${typeKey}.defaultName`)),
    );
    const [mentionLimitText, setMentionLimitText] = useState(
      String(draft.mentionLimit),
    );

    const update = (changes: Partial<AutoModRuleDraft>) =>
      setDraft((current) => ({ ...current, ...changes }));

    const me = space.members.me;
    const canTimeout = !!me?.hasAnyPermission([
      "Administrator",
      "ModerateMembers",
    ]);
    const allowedActions = AUTOMOD_ALLOWED_ACTIONS[triggerType];
    const usesKeywords =
      triggerType === AutoModTriggerType.Keyword ||
      triggerType === AutoModTriggerType.MemberProfile;
    const isProfile = triggerType === AutoModTriggerType.MemberProfile;
    const textChannels = space.channels.filter(
      (channel) => channel.type === ChannelType.Text,
    );
    const alertChannel = draft.alertChannelId
      ? app.channels.get(draft.alertChannelId)
      : undefined;
    const timeoutOption = AUTOMOD_TIMEOUT_OPTIONS.find(
      (option) => option.seconds === draft.timeoutSeconds,
    );

    const metadata = draftMetadata(triggerType, draft);
    const actions = draftActions(triggerType, draft);
    const body = {
      name: draft.name.trim(),
      triggerMetadata: metadata,
      actions,
      exemptRoleIds: draft.exemptRoleIds,
      exemptChannelIds: draft.exemptChannelIds,
    };
    const complete =
      createAutoModRuleSchema.safeParse({ ...body, triggerType }).success &&
      automodRuleIssues(triggerType, metadata, actions).length === 0 &&
      (!draft.alert || !!draft.alertChannelId);

    const refresh = () =>
      queryClient.invalidateQueries({
        queryKey: AUTOMOD_RULES_QUERY_KEY(space.id),
      });

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: () =>
        rule
          ? app.rest.patch(`/spaces/${space.id}/automod/rules/${rule.id}`, body)
          : app.rest.post(`/spaces/${space.id}/automod/rules`, {
              ...body,
              triggerType,
              enabled: true,
            }),
      onSuccess: () => {
        void refresh();
        app.toasts.success(t("automod.editor.saved"));
        void page.close();
      },
      onError: (error) =>
        app.toasts.error(formatRestError(error, t("profile.genericError"))),
    });

    const deleteRule = () => {
      if (!rule) return;
      void confirmDelete({
        title: t("automod.editor.delete"),
        description: t("automod.editor.deleteBody", { name: rule.name }),
        onConfirm: () =>
          app.rest
            .delete(`/spaces/${space.id}/automod/rules/${rule.id}`)
            .then(() => {
              void refresh();
              app.toasts.success(t("automod.editor.deleted"));
              void page.close();
            })
            .catch((error) =>
              app.toasts.error(
                formatRestError(error, t("profile.genericError")),
              ),
            ),
      });
    };

    const openAlertChannelPicker = () =>
      page.push(
        <AutoModChoicePage
          spaceId={space.id}
          options={textChannels.map((channel) => ({
            value: channel.id,
            label: channel.name ?? "",
            channelId: channel.id,
          }))}
          selected={draft.alertChannelId}
          onPick={(alertChannelId) => update({ alertChannelId })}
        />,
        {
          key: `automod-alert-channel-${rule?.id ?? triggerType}`,
          title: t("automod.editor.alertChannel"),
          size: "tall",
        },
      );

    const openTimeoutPicker = () =>
      page.push(
        <AutoModChoicePage
          spaceId={space.id}
          options={AUTOMOD_TIMEOUT_OPTIONS.map((option) => ({
            value: String(option.seconds),
            label: t(`moderation.timeoutDurations.${option.key}`),
          }))}
          selected={String(draft.timeoutSeconds)}
          onPick={(value) => update({ timeoutSeconds: Number(value) })}
        />,
        {
          key: `automod-timeout-${rule?.id ?? triggerType}`,
          title: t("automod.editor.timeoutDuration"),
        },
      );

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={t("common:save")}
            disabled={!complete || saving}
            pending={saving}
            onPress={() => save()}
          />
        }
      >
        <SheetSections>
          <SheetField
            label={t("automod.editor.name")}
            value={draft.name}
            maxLength={AUTOMOD_RULE_NAME_MAX_LENGTH}
            autoCapitalize="sentences"
            onChangeText={(name) => update({ name })}
          />

          {usesKeywords && (
            <>
              <Box gap={1}>
                <FieldLabel
                  label={t("automod.editor.keywords")}
                  description={t("automod.editor.keywordsDescription")}
                />
                <SheetField
                  value={draft.keywordsText}
                  multiline
                  placeholder={t("automod.editor.keywordsPlaceholder")}
                  accessibilityLabel={t("automod.editor.keywords")}
                  onChangeText={(keywordsText) => update({ keywordsText })}
                />
                <CountCaption
                  count={splitKeywords(draft.keywordsText).length}
                  max={AUTOMOD_KEYWORD_MAX_COUNT}
                />
              </Box>
              <Box gap={1}>
                <FieldLabel
                  label={t("automod.editor.regex")}
                  description={t("automod.editor.regexDescription")}
                />
                <SheetField
                  value={draft.regexText}
                  multiline
                  autoCorrect={false}
                  placeholder={t("automod.editor.regexPlaceholder")}
                  accessibilityLabel={t("automod.editor.regex")}
                  style={{ fontFamily: "monospace" }}
                  onChangeText={(regexText) => update({ regexText })}
                />
                <CountCaption
                  count={splitLines(draft.regexText).length}
                  max={AUTOMOD_REGEX_MAX_COUNT}
                />
              </Box>
            </>
          )}

          {triggerType === AutoModTriggerType.KeywordPreset && (
            <SheetSection label={t("automod.editor.presets")}>
              {PRESETS.map((preset) => (
                <SheetRow
                  key={preset}
                  label={t(
                    `automod.editor.presetNames.${PRESET_KEYS[preset]}.title`,
                  )}
                  description={t(
                    `automod.editor.presetNames.${PRESET_KEYS[preset]}.description`,
                  )}
                  switchValue={draft.presets.includes(preset)}
                  onPress={() =>
                    update({
                      presets: draft.presets.includes(preset)
                        ? draft.presets.filter((entry) => entry !== preset)
                        : [...draft.presets, preset],
                    })
                  }
                />
              ))}
            </SheetSection>
          )}

          {(usesKeywords ||
            triggerType === AutoModTriggerType.KeywordPreset) && (
            <Box gap={1}>
              <FieldLabel
                label={t("automod.editor.allowList")}
                description={t("automod.editor.allowListDescription")}
              />
              <SheetField
                value={draft.allowText}
                multiline
                accessibilityLabel={t("automod.editor.allowList")}
                onChangeText={(allowText) => update({ allowText })}
              />
            </Box>
          )}

          {triggerType === AutoModTriggerType.MentionSpam && (
            <Box gap={1}>
              <FieldLabel
                label={t("automod.editor.mentionLimit")}
                description={t("automod.editor.mentionLimitDescription")}
              />
              <SheetField
                value={mentionLimitText}
                keyboardType="number-pad"
                accessibilityLabel={t("automod.editor.mentionLimit")}
                onChangeText={(text) => {
                  const digits = text.replace(/\D/g, "");
                  setMentionLimitText(digits);
                  update({
                    mentionLimit: Math.min(
                      AUTOMOD_MENTION_LIMIT_MAX,
                      Math.max(1, Number(digits) || 1),
                    ),
                  });
                }}
                onBlur={() => setMentionLimitText(String(draft.mentionLimit))}
              />
            </Box>
          )}

          {triggerType === AutoModTriggerType.Spam && (
            <SheetSection label={t("automod.editor.spamChecks")}>
              {SPAM_CHECK_KEYS.map((check) => (
                <SheetRow
                  key={check}
                  label={t(`automod.editor.spamCheck.${check}.title`)}
                  description={t(
                    `automod.editor.spamCheck.${check}.description`,
                    {
                      count: AUTOMOD_SPAM_THRESHOLDS[check].count,
                      perMessage: AUTOMOD_SPAM_THRESHOLDS.linkFloods.perMessage,
                      seconds:
                        AUTOMOD_SPAM_THRESHOLDS.fastFlooding.windowSeconds,
                    },
                  )}
                  switchValue={draft.spam[check]}
                  onPress={() =>
                    update({
                      spam: { ...draft.spam, [check]: !draft.spam[check] },
                    })
                  }
                />
              ))}
            </SheetSection>
          )}

          <Box gap={1}>
            <FieldLabel
              label={t("automod.editor.actions")}
              description={t("automod.editor.actionsDescription")}
            />
            <SheetSection>
              <SheetRow
                label={t("automod.editor.blockMessage.title")}
                description={
                  isProfile
                    ? t("automod.editor.blockMessage.profileDescription")
                    : t("automod.editor.blockMessage.description")
                }
                switchValue={draft.block}
                onPress={() => update({ block: !draft.block })}
              />
            </SheetSection>
            {draft.block && (
              <SheetField
                value={draft.customMessage}
                maxLength={AUTOMOD_CUSTOM_MESSAGE_MAX_LENGTH}
                autoCapitalize="sentences"
                placeholder={t("automod.editor.customMessagePlaceholder")}
                accessibilityLabel={t("automod.editor.customMessage")}
                onChangeText={(customMessage) => update({ customMessage })}
              />
            )}
            <SheetSection>
              <SheetRow
                label={t("automod.editor.sendAlert.title")}
                description={t("automod.editor.sendAlert.description")}
                switchValue={draft.alert}
                onPress={() => update({ alert: !draft.alert })}
              />
              {draft.alert && (
                <SheetRow
                  label={t("automod.editor.alertChannel")}
                  labelNode={
                    alertChannel ? (
                      <ChannelName
                        name={alertChannel.name}
                        spaceId={space.id}
                        hash
                        level="body-md"
                      />
                    ) : undefined
                  }
                  description={
                    alertChannel
                      ? t("automod.editor.alertChannel")
                      : t("automod.editor.pickChannel")
                  }
                  caret
                  onPress={openAlertChannelPicker}
                />
              )}
            </SheetSection>
            {allowedActions.includes(AutoModActionType.Timeout) && (
              <SheetSection>
                <SheetRow
                  label={t("automod.editor.timeout.title")}
                  description={
                    canTimeout
                      ? t("automod.editor.timeout.description")
                      : t("automod.editor.timeoutNeedsPermission")
                  }
                  switchValue={draft.timeout}
                  disabled={!canTimeout && !draft.timeout}
                  onPress={() => update({ timeout: !draft.timeout })}
                />
                {draft.timeout && (
                  <SheetRow
                    label={t("automod.editor.timeoutDuration")}
                    description={
                      timeoutOption
                        ? t(`moderation.timeoutDurations.${timeoutOption.key}`)
                        : undefined
                    }
                    caret
                    onPress={openTimeoutPicker}
                  />
                )}
              </SheetSection>
            )}
          </Box>

          <Box gap={1}>
            <FieldLabel
              label={t("automod.editor.exemptRoles")}
              description={t("automod.editor.exemptRolesDescription")}
            />
            <OnboardingItemPicker
              pickerKey={`automod-exempt-roles-${rule?.id ?? triggerType}`}
              items={onboardingRoleItems(space, { unsafe: "", aboveYou: "" })
                .filter((item) => item.id !== space.id)
                .map((item) => ({ ...item, disabledReason: null }))}
              selected={draft.exemptRoleIds}
              max={AUTOMOD_EXEMPT_ROLES_MAX}
              addLabel={t("automod.editor.addRole")}
              searchPlaceholder={t("automod.editor.searchRoles")}
              emptyLabel={t("automod.editor.noMatches")}
              onChange={(exemptRoleIds) => update({ exemptRoleIds })}
            />
          </Box>

          {!isProfile && (
            <Box gap={1}>
              <FieldLabel
                label={t("automod.editor.exemptChannels")}
                description={t("automod.editor.exemptChannelsDescription")}
              />
              <OnboardingItemPicker
                pickerKey={`automod-exempt-channels-${rule?.id ?? triggerType}`}
                items={onboardingChannelItems(
                  space,
                  t("automod.editor.categoryHint"),
                )}
                selected={draft.exemptChannelIds}
                max={AUTOMOD_EXEMPT_CHANNELS_MAX}
                addLabel={t("automod.editor.addChannel")}
                searchPlaceholder={t("automod.editor.searchChannels")}
                emptyLabel={t("automod.editor.noMatches")}
                onChange={(exemptChannelIds) => update({ exemptChannelIds })}
              />
            </Box>
          )}

          {!complete && (
            <Box px={1}>
              <Typography level="body-xs" textColor="muted">
                {t("automod.editor.incomplete")}
              </Typography>
            </Box>
          )}

          {rule && (
            <SheetSection>
              <SheetRow
                label={t("automod.editor.delete")}
                icon={TrashIcon}
                danger
                onPress={deleteRule}
              />
            </SheetSection>
          )}
        </SheetSections>
      </SheetPage>
    );
  },
);
