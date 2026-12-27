import {
  type APIAutoModAction,
  type APIAutoModRule,
  type APIAutoModSpamChecks,
  type APIAutoModTriggerMetadata,
  AUTOMOD_ALLOWED_ACTIONS,
  AutoModActionType,
  AutoModKeywordPreset,
  AutoModTriggerType,
} from "@mutualzz/types";

export const AUTOMOD_RULES_QUERY_KEY = (spaceId: string) => [
  "space-automod-rules",
  spaceId,
];

export const TRIGGER_TYPE_KEYS: Record<
  AutoModTriggerType,
  "keyword" | "preset" | "mentionSpam" | "spam" | "profile"
> = {
  [AutoModTriggerType.Keyword]: "keyword",
  [AutoModTriggerType.KeywordPreset]: "preset",
  [AutoModTriggerType.MentionSpam]: "mentionSpam",
  [AutoModTriggerType.Spam]: "spam",
  [AutoModTriggerType.MemberProfile]: "profile",
};

export const SINGLE_RULE_TYPES = [
  AutoModTriggerType.KeywordPreset,
  AutoModTriggerType.MentionSpam,
  AutoModTriggerType.Spam,
  AutoModTriggerType.MemberProfile,
] as const;

export const PRESET_KEYS: Record<
  AutoModKeywordPreset,
  "profanity" | "sexualContent" | "slurs"
> = {
  [AutoModKeywordPreset.Profanity]: "profanity",
  [AutoModKeywordPreset.SexualContent]: "sexualContent",
  [AutoModKeywordPreset.Slurs]: "slurs",
};

export const SPAM_CHECK_KEYS: (keyof APIAutoModSpamChecks)[] = [
  "repeatedMessages",
  "linkFloods",
  "mentionRaids",
  "fastFlooding",
];

export const DEFAULT_MENTION_LIMIT = 20;
export const DEFAULT_TIMEOUT_SECONDS = 60;

export interface AutoModRuleDraft {
  name: string;
  keywordsText: string;
  regexText: string;
  allowText: string;
  presets: AutoModKeywordPreset[];
  mentionLimit: number;
  spam: APIAutoModSpamChecks;
  block: boolean;
  customMessage: string;
  alert: boolean;
  alertChannelId: string | null;
  timeout: boolean;
  timeoutSeconds: number;
  exemptRoleIds: string[];
  exemptChannelIds: string[];
}

export const splitKeywords = (text: string) => [
  ...new Set(
    text
      .split(/[,\n]/)
      .map((entry) => entry.trim())
      .filter(Boolean),
  ),
];

export const splitLines = (text: string) => [
  ...new Set(
    text
      .split("\n")
      .map((entry) => entry.trim())
      .filter(Boolean),
  ),
];

const actionOf = (
  rule: APIAutoModRule | null,
  type: AutoModActionType,
): APIAutoModAction | undefined =>
  rule?.actions.find((action) => action.type === type);

export const draftFromRule = (
  rule: APIAutoModRule | null,
  defaultName: string,
): AutoModRuleDraft => {
  const metadata: APIAutoModTriggerMetadata = rule?.triggerMetadata ?? {};
  const alert = actionOf(rule, AutoModActionType.SendAlertMessage);
  const timeout = actionOf(rule, AutoModActionType.Timeout);
  return {
    name: rule?.name ?? defaultName,
    keywordsText: (metadata.keywordFilter ?? []).join(", "),
    regexText: (metadata.regexPatterns ?? []).join("\n"),
    allowText: (metadata.allowList ?? []).join(", "),
    presets: metadata.presets ?? [],
    mentionLimit: metadata.mentionTotalLimit ?? DEFAULT_MENTION_LIMIT,
    spam: metadata.spam ?? {
      repeatedMessages: true,
      linkFloods: true,
      mentionRaids: true,
      fastFlooding: true,
    },
    block: rule ? !!actionOf(rule, AutoModActionType.BlockMessage) : true,
    customMessage:
      actionOf(rule, AutoModActionType.BlockMessage)?.metadata?.customMessage ??
      "",
    alert: !!alert,
    alertChannelId: alert?.metadata?.channelId ?? null,
    timeout: !!timeout,
    timeoutSeconds:
      timeout?.metadata?.durationSeconds ?? DEFAULT_TIMEOUT_SECONDS,
    exemptRoleIds: rule?.exemptRoleIds ?? [],
    exemptChannelIds: rule?.exemptChannelIds ?? [],
  };
};

export const draftMetadata = (
  triggerType: AutoModTriggerType,
  draft: AutoModRuleDraft,
): APIAutoModTriggerMetadata => {
  if (
    triggerType === AutoModTriggerType.Keyword ||
    triggerType === AutoModTriggerType.MemberProfile
  )
    return {
      keywordFilter: splitKeywords(draft.keywordsText),
      regexPatterns: splitLines(draft.regexText),
      allowList: splitKeywords(draft.allowText),
    };
  if (triggerType === AutoModTriggerType.KeywordPreset)
    return {
      presets: draft.presets,
      allowList: splitKeywords(draft.allowText),
    };
  if (triggerType === AutoModTriggerType.MentionSpam)
    return { mentionTotalLimit: draft.mentionLimit };
  return { spam: draft.spam };
};

export const draftActions = (
  triggerType: AutoModTriggerType,
  draft: AutoModRuleDraft,
): APIAutoModAction[] => {
  const allowed = AUTOMOD_ALLOWED_ACTIONS[triggerType];
  const actions: APIAutoModAction[] = [];
  if (draft.block)
    actions.push({
      type: AutoModActionType.BlockMessage,
      metadata: { customMessage: draft.customMessage.trim() || null },
    });
  if (draft.alert && draft.alertChannelId)
    actions.push({
      type: AutoModActionType.SendAlertMessage,
      metadata: { channelId: draft.alertChannelId },
    });
  if (draft.timeout && allowed.includes(AutoModActionType.Timeout))
    actions.push({
      type: AutoModActionType.Timeout,
      metadata: { durationSeconds: draft.timeoutSeconds },
    });
  return actions;
};

export const ruleActionTypes = (rule: APIAutoModRule) =>
  rule.actions.map((action) => action.type);
