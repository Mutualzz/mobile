import { Button } from "@components/Button";
import { DashedAddButton } from "@components/SpaceSettings/DashedAddButton";
import {
  SettingsCard,
  SettingsListRow,
  SettingsScroll,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import {
  type APIAutoModRule,
  AUTOMOD_RULE_LIMITS,
  AutoModActionType,
  AutoModTriggerType,
} from "@mutualzz/types";
import {
  Box,
  CircularProgress,
  Divider,
  Typography,
} from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { AutoModRuleEditorPage } from "./AutoModRuleEditorPage";
import {
  AUTOMOD_RULES_QUERY_KEY,
  ruleActionTypes,
  SINGLE_RULE_TYPES,
  TRIGGER_TYPE_KEYS,
} from "./automod.utils";

interface Props {
  space: Space;
}

const ACTION_SUMMARY_KEYS = {
  [AutoModActionType.BlockMessage]: "automod.actionSummary.block",
  [AutoModActionType.SendAlertMessage]: "automod.actionSummary.alert",
  [AutoModActionType.Timeout]: "automod.actionSummary.timeout",
} as const;

export const SpaceAutoModSettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { show } = useSheet();
  const queryClient = useQueryClient();
  const queryKey = AUTOMOD_RULES_QUERY_KEY(space.id);

  const {
    data: rules,
    isLoading,
    isError,
  } = useQuery({
    queryKey,
    queryFn: () =>
      app.rest.get<APIAutoModRule[]>(`/spaces/${space.id}/automod/rules`),
  });

  const { mutate: toggleRule, variables: togglingRule } = useMutation({
    mutationFn: ({
      rule,
      enabled,
    }: {
      rule: APIAutoModRule;
      enabled: boolean;
    }) =>
      app.rest.patch<APIAutoModRule, { enabled: boolean }>(
        `/spaces/${space.id}/automod/rules/${rule.id}`,
        { enabled },
      ),
    onSuccess: (updated) =>
      queryClient.setQueryData<APIAutoModRule[]>(queryKey, (current) =>
        current?.map((rule) => (rule.id === updated.id ? updated : rule)),
      ),
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("profile.genericError"))),
  });

  const openEditor = (
    triggerType: AutoModTriggerType,
    rule: APIAutoModRule | null,
  ) =>
    show(
      <AutoModRuleEditorPage
        space={space}
        triggerType={triggerType}
        rule={rule}
      />,
      {
        key: `automod-rule-${rule?.id ?? `new-${triggerType}`}`,
        title: rule
          ? t("automod.editor.editTitle")
          : t("automod.editor.createTitle"),
        size: "large",
      },
    );

  const summary = (rule: APIAutoModRule) =>
    ruleActionTypes(rule)
      .map((type) => t(ACTION_SUMMARY_KEYS[type]))
      .join(" · ");

  const ruleRow = (
    rule: APIAutoModRule,
    triggerType: AutoModTriggerType,
    title: string,
  ) => (
    <SettingsListRow
      accessibilityLabel={t("automod.edit")}
      onPress={() => openEditor(triggerType, rule)}
    >
      <SettingsToggleRow
        title={title}
        description={summary(rule)}
        checked={rule.enabled}
        disabled={togglingRule?.rule.id === rule.id}
        onChange={(enabled) => toggleRule({ rule, enabled })}
      />
    </SettingsListRow>
  );

  if (isLoading)
    return (
      <Box alignItems="center" justifyContent="center" p={6}>
        <CircularProgress />
      </Box>
    );

  if (isError || !rules)
    return (
      <Box p={4}>
        <Typography level="body-sm" color="danger" variant="plain">
          {t("automod.loadError")}
        </Typography>
      </Box>
    );

  const keywordRules = rules.filter(
    (rule) => rule.triggerType === AutoModTriggerType.Keyword,
  );
  const keywordLimit = AUTOMOD_RULE_LIMITS[AutoModTriggerType.Keyword];

  return (
    <SettingsScroll>
      <Typography level="body-sm" textColor="muted">
        {t("automod.description")}
      </Typography>

      <SettingsCard
        title={t("automod.types.keyword.title")}
        description={t("automod.types.keyword.description")}
        gap={12}
      >
        {keywordRules.map((rule) => (
          <Fragment key={rule.id}>
            <Divider lineColor="muted" style={{ opacity: 0.25 }} />
            {ruleRow(rule, AutoModTriggerType.Keyword, rule.name)}
          </Fragment>
        ))}
        <DashedAddButton
          label={
            keywordRules.length >= keywordLimit
              ? t("automod.keywordLimit")
              : t("automod.addKeywordRule")
          }
          disabled={keywordRules.length >= keywordLimit}
          onPress={() => openEditor(AutoModTriggerType.Keyword, null)}
        />
      </SettingsCard>

      {SINGLE_RULE_TYPES.map((triggerType) => {
        const typeKey = TRIGGER_TYPE_KEYS[triggerType];
        const rule = rules.find((entry) => entry.triggerType === triggerType);
        return (
          <SettingsCard
            key={triggerType}
            title={t(`automod.types.${typeKey}.title`)}
            description={t(`automod.types.${typeKey}.description`)}
            gap={12}
          >
            {rule ? (
              <>
                <Divider lineColor="muted" style={{ opacity: 0.25 }} />
                {ruleRow(rule, triggerType, rule.name)}
              </>
            ) : (
              <Box flexDirection="row">
                <Button
                  size="sm"
                  color="primary"
                  onPress={() => openEditor(triggerType, null)}
                >
                  {t("automod.setUp")}
                </Button>
              </Box>
            )}
          </SettingsCard>
        );
      })}
    </SettingsScroll>
  );
});
