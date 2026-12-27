import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import {
  spaceRulesQueryKey,
  useSpaceRules,
} from "@components/SpaceRules/spaceRules.utils";
import {
  SettingsSection,
  SettingsStackSection,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceRules,
  type HttpException,
  SPACE_RULE_MAX_LENGTH,
  SPACE_RULES_MAX,
} from "@mutualzz/types";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { TrashIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DashedAddButton } from "./DashedAddButton";

interface RulesDraft {
  enabled: boolean;
  rules: string[];
}

const toDraft = (source: APISpaceRules | undefined): RulesDraft => ({
  enabled: source?.enabled ?? false,
  rules: source?.rules ?? [],
});

const sameDraft = (left: RulesDraft, right: RulesDraft) =>
  left.enabled === right.enabled &&
  left.rules.length === right.rules.length &&
  left.rules.every((rule, index) => rule === right.rules[index]);

interface Props {
  space: Space;
}

export const SpaceRulesScreeningSettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { theme } = useTheme();
  const { t } = useTranslation("space");
  const { data, isLoading } = useSpaceRules(space.id);
  const [draft, setDraft] = useState<RulesDraft>(() => toDraft(data));

  useEffect(() => {
    if (data) setDraft(toDraft(data));
  }, [data]);

  const saved = toDraft(data);
  const trimmedRules = draft.rules.map((rule) => rule.trim());
  const hasEmptyRule = trimmedRules.some((rule) => rule.length === 0);
  const canEnable = trimmedRules.length > 0 && !hasEmptyRule;
  const dirty = !isLoading && !sameDraft(draft, saved);

  const { mutate: save, isPending: saving } = useMutation({
    mutationFn: () =>
      app.rest.put<APISpaceRules, RulesDraft>(`/spaces/${space.id}/rules`, {
        enabled: draft.enabled,
        rules: trimmedRules,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(spaceRulesQueryKey(space.id), updated);
      space.rulesScreeningEnabled = updated.enabled;
      setDraft(toDraft(updated));
      app.toasts.success(t("rules.settings.saved"));
    },
    onError: (error: HttpException) =>
      app.toasts.error(
        error.errors?.[0]?.message ??
          error.message ??
          t("rules.settings.saveFailed"),
      ),
  });

  const updateRule = (index: number, value: string) =>
    setDraft((current) => ({
      ...current,
      rules: current.rules.map((rule, ruleIndex) =>
        ruleIndex === index ? value : rule,
      ),
    }));

  const removeRule = (index: number) =>
    setDraft((current) => {
      const rules = current.rules.filter((_, ruleIndex) => ruleIndex !== index);
      return { enabled: rules.length > 0 && current.enabled, rules };
    });

  return (
    <SettingsStackSection
      title={t("rules.settings.title")}
      description={t("rules.settings.description")}
    >
      <SettingsSection>
        <SettingsToggleRow
          title={t("rules.settings.enable")}
          description={
            canEnable
              ? t("rules.settings.enableDescription")
              : t("rules.settings.needsRule")
          }
          checked={draft.enabled}
          disabled={saving || isLoading || (!draft.enabled && !canEnable)}
          onChange={(enabled) =>
            setDraft((current) => ({ ...current, enabled }))
          }
        />
      </SettingsSection>

      <Box gap={1}>
        {draft.rules.map((rule, index) => (
          <Paper
            key={index}
            variant="outlined"
            p={1.5}
            gap={1.5}
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              borderRadius: 12,
            }}
          >
            <Box pt={1} style={{ flexShrink: 0 }}>
              <Typography level="body-md" weight={700}>
                {index + 1}.
              </Typography>
            </Box>
            <Box style={{ flex: 1, minWidth: 0 }}>
              <InputDefault
                fullWidth
                multiline
                value={rule}
                maxLength={SPACE_RULE_MAX_LENGTH}
                editable={!saving}
                placeholder={t("rules.settings.rulePlaceholder")}
                accessibilityLabel={t("rules.settings.ruleLabel", {
                  number: index + 1,
                })}
                onChangeText={(value) => updateRule(index, value)}
              />
            </Box>
            <IconButton
              size="sm"
              variant="plain"
              color="danger"
              disabled={saving}
              accessibilityLabel={t("rules.settings.removeRule")}
              onPress={() => removeRule(index)}
            >
              <TrashIcon size={18} color={theme.colors.danger} />
            </IconButton>
          </Paper>
        ))}
        {draft.rules.length < SPACE_RULES_MAX && (
          <DashedAddButton
            label={t("rules.settings.addRule", {
              count: draft.rules.length,
              max: SPACE_RULES_MAX,
            })}
            disabled={saving || isLoading}
            onPress={() =>
              setDraft((current) => ({
                ...current,
                rules: [...current.rules, ""],
              }))
            }
          />
        )}
      </Box>

      <SettingsDraft
        dirty={dirty}
        saving={saving}
        canSave={!hasEmptyRule && (!draft.enabled || canEnable)}
        onSave={() => save()}
        onReset={() => setDraft(saved)}
      />
    </SettingsStackSection>
  );
});
