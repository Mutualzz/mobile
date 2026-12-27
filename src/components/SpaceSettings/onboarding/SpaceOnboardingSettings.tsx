import { Button } from "@components/Button";
import { onboardingPreview } from "@components/SpaceOnboarding/onboardingPreview";
import {
  everyoneCanView,
  groupOnboardingChannels,
  onboardingCategoryChildren,
  onboardingQueryKey,
  onboardingRequirementCounts,
} from "@components/SpaceOnboarding/spaceOnboarding.utils";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { useSpaceGuide } from "@components/SpaceGuide/useSpaceGuide";
import {
  SettingsActionRow,
  SettingsScroll,
  SettingsSection,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import {
  SettingsDraft,
  useSkipLeaveGuard,
} from "@contexts/SettingsDrafts.context";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceOnboarding,
  type HttpException,
  ONBOARDING_MAX_DEFAULT_CHANNELS,
  ONBOARDING_MAX_PROMPTS,
  ONBOARDING_MIN_DEFAULT_CHANNELS,
  ONBOARDING_MIN_SENDABLE_CHANNELS,
  SpaceOnboardingMode,
} from "@mutualzz/types";
import {
  Box,
  CircularProgress,
  Divider,
  LinearProgress,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  WarningCircleIcon,
} from "phosphor-react-native";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackHandler } from "react-native";
import Sortable from "react-native-sortables";
import { DashedAddButton } from "../DashedAddButton";
import {
  OnboardingChannelSummary,
  OnboardingDefaultChannels,
} from "./OnboardingChannelLists";
import { OnboardingQuestionCard } from "./OnboardingQuestionCard";
import { SpaceGuideSettings } from "./guide/SpaceGuideSettings";
import {
  emptyPrompt,
  isPromptComplete,
  type OnboardingDraft,
  type OnboardingPromptDraft,
  toOnboardingBody,
  toOnboardingDraft,
  toPreviewOnboarding,
} from "./onboardingDraft";

type OnboardingPage = "overview" | "preJoin" | "postJoin" | "guide";

interface Props {
  space: Space;
}

const RequirementLine = ({ met, label }: { met: boolean; label: string }) => {
  const { theme } = useTheme();
  const Icon = met ? CheckCircleIcon : WarningCircleIcon;
  return (
    <Box flexDirection="row" alignItems="center" gap={1}>
      <Icon
        size={18}
        weight="fill"
        color={met ? theme.colors.success : theme.colors.warning}
      />
      <Box style={{ flex: 1, minWidth: 0 }}>
        <Typography level="body-sm">{label}</Typography>
      </Box>
    </Box>
  );
};

const PageHeader = ({
  title,
  description,
  links,
}: {
  title?: string;
  description: string;
  links?: ReactNode;
}) => (
  <Box gap={0.5}>
    {title && (
      <Typography level="title-md" weight={700} accessibilityRole="header">
        {title}
      </Typography>
    )}
    <Typography level="body-sm" textColor="muted">
      {description}
    </Typography>
    {links}
  </Box>
);

const sameDraft = (first: OnboardingDraft, second: OnboardingDraft) =>
  JSON.stringify(toOnboardingBody(first)) ===
  JSON.stringify(toOnboardingBody(second));

export const SpaceOnboardingSettings = observer(({ space }: Props) => {
  const { t } = useTranslation(["space", "common"]);
  const app = useAppStore();
  const { theme } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const skipLeaveGuard = useSkipLeaveGuard();
  const { data, isLoading } = useSpaceOnboarding(space.id);
  const { data: guide } = useSpaceGuide(space.id);
  const [draft, setDraft] = useState<OnboardingDraft | null>(null);
  const [page, setPage] = useState<OnboardingPage>("overview");

  useEffect(() => {
    if (data && !draft)
      setDraft(
        onboardingPreview.returnDraftFor(space.id) ?? toOnboardingDraft(data),
      );
  }, [data, draft, space.id]);

  useEffect(() => {
    if (draft) onboardingPreview.clearReturnDraft(space.id);
  }, [draft, space.id]);

  useFocusEffect(
    useCallback(() => {
      if (page === "overview") return;
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          setPage("overview");
          return true;
        },
      );
      return () => subscription.remove();
    }, [page]),
  );

  const baseline = data ? toOnboardingDraft(data) : null;

  const { mutate: saveOnboarding, isPending: saving } = useMutation({
    mutationFn: (current: OnboardingDraft) =>
      app.rest.put<APISpaceOnboarding, ReturnType<typeof toOnboardingBody>>(
        `/spaces/${space.id}/onboarding`,
        toOnboardingBody(current),
      ),
    onSuccess: (saved) => {
      queryClient.setQueryData(onboardingQueryKey(space.id), saved);
      setDraft(toOnboardingDraft(saved));
      app.toasts.success(t("profile.updatedSuccess"));
    },
    onError: (error: HttpException) =>
      app.toasts.error(
        error.errors?.[0]?.message ??
          error.message ??
          t("profile.genericError"),
      ),
  });

  const draftSettings = (
    <SettingsDraft
      dirty={!!draft && !!baseline && !sameDraft(draft, baseline)}
      saving={saving}
      onSave={() => {
        if (!draft) return;
        const unfinished = draft.prompts.find(
          (prompt) => !isPromptComplete(prompt),
        );
        if (unfinished) {
          app.toasts.error(t("onboarding.settings.incompleteQuestions"));
          setPage(unfinished.inOnboarding ? "preJoin" : "postJoin");
          return;
        }
        saveOnboarding(draft);
      }}
      onReset={() => {
        if (baseline) setDraft(baseline);
      }}
    />
  );

  if (isLoading || !draft)
    return (
      <Box alignItems="center" justifyContent="center" p={6}>
        <CircularProgress />
      </Box>
    );

  const updateDraft = (
    changes: (current: OnboardingDraft) => Partial<OnboardingDraft>,
  ) =>
    setDraft((current) =>
      current ? { ...current, ...changes(current) } : current,
    );

  const counts = onboardingRequirementCounts(space, draft);
  const visibleMet = counts.visible >= ONBOARDING_MIN_DEFAULT_CHANNELS;
  const sendableMet = counts.sendable >= ONBOARDING_MIN_SENDABLE_CHANNELS;
  const channelsReady = visibleMet && sendableMet;
  const preJoinPrompts = draft.prompts.filter((prompt) => prompt.inOnboarding);
  const postJoinPrompts = draft.prompts.filter(
    (prompt) => !prompt.inOnboarding,
  );
  const questionsReady = draft.prompts.every(isPromptComplete);
  const canEnable = channelsReady && questionsReady;

  const publicChannels = groupOnboardingChannels(space)
    .flatMap((group) => group.channels)
    .filter((channel) => everyoneCanView(space, channel));
  const categoryChildren = onboardingCategoryChildren(space);
  const coveredIds = new Set([
    ...draft.defaultChannelIds,
    ...draft.prompts.flatMap((prompt) =>
      prompt.options.flatMap((option) =>
        option.channelIds.flatMap(
          (channelId) => categoryChildren(channelId) ?? [channelId],
        ),
      ),
    ),
  ]);
  const missingCount = publicChannels.filter(
    (channel) => !coveredIds.has(channel.id),
  ).length;
  const coveredCount = publicChannels.length - missingCount;

  const startPreview = () => {
    skipLeaveGuard?.();
    onboardingPreview.start(
      space.id,
      toPreviewOnboarding(space.id, draft),
      draft,
    );
    router.dismissTo(`/spaces/${space.id}`);
  };

  const updatePrompt = (prompt: OnboardingPromptDraft) =>
    updateDraft((current) => ({
      prompts: current.prompts.map((item) =>
        item.key === prompt.key ? prompt : item,
      ),
    }));

  const movePrompt = (
    prompts: OnboardingPromptDraft[],
    fromIndex: number,
    toIndex: number,
  ) => {
    const fromKey = prompts[fromIndex]?.key;
    const toKey = prompts[toIndex]?.key;
    if (!fromKey || !toKey || fromKey === toKey) return;
    updateDraft((current) => {
      const oldIndex = current.prompts.findIndex(
        (prompt) => prompt.key === fromKey,
      );
      const newIndex = current.prompts.findIndex(
        (prompt) => prompt.key === toKey,
      );
      if (oldIndex < 0 || newIndex < 0) return {};
      const reordered = [...current.prompts];
      const [moved] = reordered.splice(oldIndex, 1);
      reordered.splice(newIndex, 0, moved);
      return { prompts: reordered };
    });
  };

  const previewLink = (
    <Box flexDirection="row" pt={0.5}>
      <Button size="sm" variant="plain" color="primary" onPress={startPreview}>
        {t("onboarding.settings.preview")}
      </Button>
    </Box>
  );

  const backButton = (
    <Box flexDirection="row">
      <Button
        size="sm"
        variant="outlined"
        color="neutral"
        startDecorator={
          <ArrowLeftIcon
            size={14}
            weight="bold"
            color={theme.typography.colors.primary}
          />
        }
        onPress={() => setPage("overview")}
      >
        {t("common:back")}
      </Button>
    </Box>
  );

  const questionList = (
    prompts: OnboardingPromptDraft[],
    numberOffset: number,
    inOnboarding: boolean,
  ) => (
    <Box gap={2}>
      {prompts.length > 0 && (
        <Sortable.Grid
          columns={1}
          rowGap={16}
          data={prompts}
          keyExtractor={(prompt) => prompt.key}
          customHandle
          activeItemScale={1.02}
          onDragEnd={({ fromIndex, toIndex }) =>
            movePrompt(prompts, fromIndex, toIndex)
          }
          renderItem={({ item, index }) => (
            <OnboardingQuestionCard
              space={space}
              prompt={item}
              number={numberOffset + index + 1}
              onChange={updatePrompt}
              onDelete={() =>
                updateDraft((current) => ({
                  prompts: current.prompts.filter(
                    (prompt) => prompt.key !== item.key,
                  ),
                }))
              }
            />
          )}
        />
      )}
      {draft.prompts.length < ONBOARDING_MAX_PROMPTS && (
        <DashedAddButton
          label={t("onboarding.settings.addQuestion")}
          disabled={saving}
          onPress={() =>
            updateDraft((current) => ({
              prompts: [...current.prompts, emptyPrompt(inOnboarding)],
            }))
          }
        />
      )}
    </Box>
  );

  if (page === "guide")
    return (
      <SettingsScroll key={page}>
        {draftSettings}
        <SpaceGuideSettings
          space={space}
          onboardingEnabled={!!data?.enabled}
          onBack={() => setPage("overview")}
        />
      </SettingsScroll>
    );

  if (page === "preJoin")
    return (
      <SettingsScroll key={page}>
        {draftSettings}
        {backButton}
        <PageHeader
          title={t("onboarding.settings.defaultChannels")}
          description={t("onboarding.settings.defaultChannelsDescription")}
          links={previewLink}
        />
        <SettingsSection>
          <Box gap={1}>
            <RequirementLine
              met={visibleMet}
              label={t("onboarding.settings.requirementVisible", {
                current: counts.visible,
                required: ONBOARDING_MIN_DEFAULT_CHANNELS,
              })}
            />
            <RequirementLine
              met={sendableMet}
              label={t("onboarding.settings.requirementSendable", {
                current: counts.sendable,
                required: ONBOARDING_MIN_SENDABLE_CHANNELS,
              })}
            />
          </Box>
          <SettingsToggleRow
            title={t("onboarding.settings.advancedMode")}
            description={t("onboarding.settings.advancedModeDescription")}
            checked={draft.mode === SpaceOnboardingMode.Advanced}
            disabled={saving}
            onChange={(checked) =>
              updateDraft(() => ({
                mode: checked
                  ? SpaceOnboardingMode.Advanced
                  : SpaceOnboardingMode.Default,
              }))
            }
          />
        </SettingsSection>
        <OnboardingChannelSummary
          space={space}
          selected={draft.defaultChannelIds}
          sendable={counts.sendable}
        />
        <OnboardingDefaultChannels
          space={space}
          selected={draft.defaultChannelIds}
          onChange={(defaultChannelIds) =>
            updateDraft(() => ({
              defaultChannelIds: defaultChannelIds.slice(
                0,
                ONBOARDING_MAX_DEFAULT_CHANNELS,
              ),
            }))
          }
        />
        <Divider lineColor="muted" style={{ opacity: 0.25 }} />
        <PageHeader
          title={t("onboarding.settings.preJoinQuestions")}
          description={t("onboarding.settings.preJoinQuestionsDescription")}
        />
        {questionList(preJoinPrompts, 0, true)}
      </SettingsScroll>
    );

  if (page === "postJoin")
    return (
      <SettingsScroll key={page}>
        {draftSettings}
        {backButton}
        <PageHeader
          title={t("onboarding.settings.postJoinQuestions")}
          description={t("onboarding.settings.postJoinQuestionsDescription")}
          links={previewLink}
        />
        {publicChannels.length > 0 && (
          <SettingsSection>
            <Box flexDirection="row" alignItems="center" gap={3}>
              <Box style={{ flex: 1, minWidth: 0 }}>
                <Typography level="body-xs" textColor="muted">
                  {missingCount === 0
                    ? t("onboarding.settings.coverageDone")
                    : t("onboarding.settings.coverageMissing", {
                        number: missingCount,
                      })}
                </Typography>
              </Box>
              <LinearProgress
                accessibilityLabel={t("onboarding.settings.postJoinQuestions")}
                length={120}
                determinate
                value={(coveredCount / publicChannels.length) * 100}
                color={missingCount === 0 ? "success" : "warning"}
              />
            </Box>
          </SettingsSection>
        )}
        {questionList(postJoinPrompts, preJoinPrompts.length, false)}
      </SettingsScroll>
    );

  return (
    <SettingsScroll key={page}>
      {draftSettings}
      <PageHeader
        description={t("onboarding.settings.intro")}
        links={previewLink}
      />
      <SettingsSection>
        <SettingsToggleRow
          title={t("onboarding.settings.enable")}
          description={
            !draft.enabled && !canEnable
              ? t("onboarding.settings.requirementsNotMet")
              : t("onboarding.settings.enableDescription")
          }
          checked={draft.enabled}
          disabled={saving || (!draft.enabled && !canEnable)}
          onChange={(checked) => updateDraft(() => ({ enabled: checked }))}
        />
        <SettingsActionRow
          title={t("onboarding.settings.preJoinTitle")}
          description={
            channelsReady
              ? t("onboarding.settings.preJoinStatus", {
                  channels: draft.defaultChannelIds.length,
                  questions: preJoinPrompts.length,
                })
              : t("onboarding.settings.requirementsNotMet")
          }
          actionLabel={t("onboarding.settings.edit")}
          actionColor="neutral"
          onPress={() => setPage("preJoin")}
        />
        <SettingsActionRow
          title={t("onboarding.settings.postJoinQuestions")}
          description={t("onboarding.settings.postJoinStatus", {
            covered: coveredCount,
            total: publicChannels.length,
          })}
          actionLabel={t("onboarding.settings.edit")}
          actionColor="neutral"
          onPress={() => setPage("postJoin")}
        />
        <SettingsActionRow
          title={t("guide.title")}
          description={
            guide?.enabled
              ? t("guide.settings.status", {
                  todos: guide.todos.length,
                  resources: guide.resources.length,
                })
              : t("guide.settings.statusOff")
          }
          actionLabel={t("onboarding.settings.edit")}
          actionColor="neutral"
          onPress={() => setPage("guide")}
        />
      </SettingsSection>
      {!questionsReady && (
        <Typography level="body-xs" color="warning" variant="plain">
          {t("onboarding.settings.incompleteQuestions")}
        </Typography>
      )}
    </SettingsScroll>
  );
});
