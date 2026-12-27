import {
  type APISpaceOnboarding,
  OnboardingPromptType,
  SpaceOnboardingMode,
} from "@mutualzz/types";

export interface OnboardingOptionDraft {
  key: string;
  id?: string;
  title: string;
  description: string;
  emojiUnicode: string | null;
  emojiId: string | null;
  roleIds: string[];
  channelIds: string[];
}

export interface OnboardingPromptDraft {
  key: string;
  id?: string;
  type: OnboardingPromptType;
  title: string;
  singleSelect: boolean;
  required: boolean;
  inOnboarding: boolean;
  options: OnboardingOptionDraft[];
}

export interface OnboardingDraft {
  enabled: boolean;
  mode: SpaceOnboardingMode;
  defaultChannelIds: string[];
  prompts: OnboardingPromptDraft[];
}

const DROPDOWN_AFTER_OPTIONS = 12;

const promptType = (prompt: OnboardingPromptDraft) =>
  prompt.options.length > DROPDOWN_AFTER_OPTIONS
    ? OnboardingPromptType.Dropdown
    : OnboardingPromptType.MultipleChoice;

let draftKeyCounter = 0;
export const newDraftKey = () => `draft-${++draftKeyCounter}`;

export const emptyOption = (): OnboardingOptionDraft => ({
  key: newDraftKey(),
  title: "",
  description: "",
  emojiUnicode: null,
  emojiId: null,
  roleIds: [],
  channelIds: [],
});

export const emptyPrompt = (inOnboarding: boolean): OnboardingPromptDraft => ({
  key: newDraftKey(),
  type: OnboardingPromptType.MultipleChoice,
  title: "",
  singleSelect: false,
  required: false,
  inOnboarding,
  options: [],
});

export const toOnboardingDraft = (
  onboarding: APISpaceOnboarding | undefined,
): OnboardingDraft => ({
  enabled: onboarding?.enabled ?? false,
  mode: onboarding?.mode ?? SpaceOnboardingMode.Default,
  defaultChannelIds: onboarding?.defaultChannelIds ?? [],
  prompts: (onboarding?.prompts ?? []).map((prompt) => ({
    key: prompt.id,
    id: prompt.id,
    type: prompt.type,
    title: prompt.title,
    singleSelect: prompt.singleSelect,
    required: prompt.required,
    inOnboarding: prompt.inOnboarding,
    options: prompt.options.map((option) => ({
      key: option.id,
      id: option.id,
      title: option.title,
      description: option.description ?? "",
      emojiUnicode: option.emojiUnicode,
      emojiId: option.emojiId,
      roleIds: option.roleIds,
      channelIds: option.channelIds,
    })),
  })),
});

export const toOnboardingBody = (draft: OnboardingDraft) => ({
  enabled: draft.enabled,
  mode: draft.mode,
  defaultChannelIds: draft.defaultChannelIds,
  prompts: draft.prompts.map((prompt) => ({
    ...(prompt.id ? { id: prompt.id } : {}),
    type: promptType(prompt),
    title: prompt.title.trim(),
    singleSelect: prompt.singleSelect,
    required: prompt.inOnboarding && prompt.required,
    inOnboarding: prompt.inOnboarding,
    options: prompt.options.map((option) => ({
      ...(option.id ? { id: option.id } : {}),
      title: option.title.trim(),
      description: option.description.trim() || null,
      emojiUnicode: option.emojiUnicode,
      emojiId: option.emojiId,
      roleIds: option.roleIds,
      channelIds: option.channelIds,
    })),
  })),
});

export const isOptionComplete = (option: OnboardingOptionDraft) =>
  option.title.trim().length > 0 &&
  (option.roleIds.length > 0 || option.channelIds.length > 0);

export const isPromptComplete = (prompt: OnboardingPromptDraft) =>
  prompt.title.trim().length > 0 &&
  prompt.options.length > 0 &&
  prompt.options.every(isOptionComplete);

export const toPreviewOnboarding = (
  spaceId: string,
  draft: OnboardingDraft,
): APISpaceOnboarding => ({
  spaceId,
  enabled: true,
  mode: draft.mode,
  defaultChannelIds: draft.defaultChannelIds,
  responses: [],
  prompts: draft.prompts.map((prompt) => ({
    id: prompt.key,
    type: promptType(prompt),
    title: prompt.title,
    singleSelect: prompt.singleSelect,
    required: prompt.required,
    inOnboarding: prompt.inOnboarding,
    options: prompt.options.map((option) => ({
      id: option.key,
      title: option.title,
      description: option.description.trim() || null,
      emojiUnicode: option.emojiUnicode,
      emojiId: option.emojiId,
      roleIds: option.roleIds,
      channelIds: option.channelIds,
    })),
  })),
});
