import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceRulesList } from "@components/SpaceRules/SpaceRulesList";
import { useSpaceRules } from "@components/SpaceRules/spaceRules.utils";
import { spaceGuideQueryKey } from "@components/SpaceGuide/spaceGuide.utils";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useKeyboardChromeInset } from "@hooks/useKeyboardChromeInset";
import { useAppStore } from "@hooks/useStores";
import type {
  APISpaceGuide,
  APISpaceOnboarding,
  HttpException,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Checkbox, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { ArrowLeftIcon, ArrowRightIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, ScrollView, StyleSheet } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { OnboardingPromptAnswers } from "./OnboardingPromptAnswers";
import {
  clearLiveOnboardingSession,
  type OnboardingSession,
} from "./onboardingSession";
import {
  firstOnboardingChannel,
  onboardingQueryKey,
} from "./spaceOnboarding.utils";

const SPLASH_DURATION = 2200;
const SPLASH_ICON_SIZE = 128;

interface Props {
  space: Space;
  onboarding: APISpaceOnboarding;
  session: OnboardingSession;
  preview?: boolean;
  showSplash?: boolean;
  onExitPreview?: () => void;
}

export const SpaceOnboardingFlow = observer(
  ({
    space,
    onboarding,
    session,
    preview = false,
    showSplash = true,
    onExitPreview,
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation(["space", "common"]);
    const { navigate } = useAppNavigation();
    const router = useRouter();
    const queryClient = useQueryClient();
    const reducedMotion = !!app.settings?.reducedMotion;
    const chromeInset = useKeyboardChromeInset();
    const prompts = onboarding.prompts.filter((prompt) => prompt.inOnboarding);
    const hasRulesStep =
      space.rulesScreeningEnabled &&
      (preview || !!space.members.me?.flags.has("PendingRules"));
    const { data: rulesData } = useSpaceRules(space.id, hasRulesStep);
    const [agreedToRules, setAgreedToRules] = useState(false);
    const totalSteps = prompts.length + (hasRulesStep ? 1 : 0);
    const lastIndex = Math.max(totalSteps - 1, 0);
    const stepIndex = Math.min(session.stepIndex, lastIndex);
    const prompt = prompts[stepIndex];
    const onRulesStep = hasRulesStep && stepIndex === prompts.length;
    const isLast = stepIndex === lastIndex;
    const promptAnswers = prompt ? (session.answers[prompt.id] ?? []) : [];
    const hasAnswer = onRulesStep ? agreedToRules : promptAnswers.length > 0;
    const canContinue = onRulesStep
      ? agreedToRules
      : !prompt || !prompt.required || hasAnswer;
    const [splashVisible, setSplashVisible] = useState(
      () =>
        showSplash &&
        totalSteps > 0 &&
        session.stepIndex === 0 &&
        Object.keys(session.answers).length === 0,
    );

    useEffect(() => {
      if (!splashVisible) return;
      const timer = setTimeout(() => setSplashVisible(false), SPLASH_DURATION);
      return () => clearTimeout(timer);
    }, [splashVisible]);

    const { mutate: finish, isPending: finishing } = useMutation({
      mutationFn: async () => {
        const updated = await app.rest.put<
          APISpaceOnboarding,
          { optionIds: string[] }
        >(`/spaces/${space.id}/members/@me/onboarding`, {
          optionIds: session.selectedOptionIds,
        });
        if (hasRulesStep)
          await app.rest.put(`/spaces/${space.id}/members/@me/screening`, {});
        return updated;
      },
      onSuccess: async (updated) => {
        queryClient.setQueryData(onboardingQueryKey(space.id), updated);
        clearLiveOnboardingSession(space.id);
        const guide = updated.enabled
          ? await queryClient
              .fetchQuery({
                queryKey: spaceGuideQueryKey(space.id),
                queryFn: () =>
                  app.rest.get<APISpaceGuide>(`/spaces/${space.id}/guide`),
              })
              .catch(() => null)
          : null;
        space.members.me?.markOnboardingCompleted(hasRulesStep);
        const channel = firstOnboardingChannel(space, updated);
        if (channel) navigate(`/spaces/channel/${channel.id}`);
        if (guide?.enabled) router.push(`/spaces/guide/${space.id}`);
      },
      onError: (error: HttpException) =>
        app.toasts.error(
          error.errors?.[0]?.message ??
            error.message ??
            t("onboarding.flow.finishFailed"),
        ),
    });

    const goNext = () => {
      if (!canContinue || finishing) return;
      if (!isLast) {
        session.setStep(stepIndex + 1);
        return;
      }
      if (preview) onExitPreview?.();
      else finish();
    };

    const roleNames = prompt
      ? [
          ...new Set(
            prompt.options
              .filter((option) => promptAnswers.includes(option.id))
              .flatMap((option) => option.roleIds),
          ),
        ]
          .map((roleId) => space.roles.get(roleId)?.name)
          .filter((name) => !!name)
          .map((name) => `@${name}`)
      : [];

    const hint = onRulesStep
      ? null
      : roleNames.length === 1
        ? t("onboarding.flow.receiveRole", { role: roleNames[0] })
        : roleNames.length > 1
          ? t("onboarding.flow.receiveRoles", { roles: roleNames.join(", ") })
          : prompt
            ? prompt.singleSelect
              ? t("onboarding.flow.pickOne")
              : t("onboarding.flow.pickMany")
            : null;

    const nextLabel = isLast
      ? `${t("common:finish")} 🎉`
      : hasAnswer || prompt?.required
        ? t("onboarding.flow.next")
        : t("onboarding.flow.skip");

    const bannerUrl = space.guideBannerUrl ?? space.bannerUrl;
    const backdrop =
      space.bannerColor ??
      formatColor(theme.colors.primary, { format: "hexa", alpha: 35 });

    const progress = (
      <Typography level="body-sm" textColor="muted">
        {t("onboarding.flow.progress", {
          current: stepIndex + 1,
          total: totalSteps,
        })}
        {prompt?.required && !onRulesStep ? (
          <>
            {" · "}
            <Typography level="body-sm" color="primary" variant="plain">
              {t("onboarding.flow.required")}
            </Typography>
          </>
        ) : null}
      </Typography>
    );

    return (
      <Screen style={{ flexDirection: "column" }}>
        {preview && (
          <Box
            gap={1}
            px={2}
            py={1}
            style={{
              alignItems: "flex-start",
              backgroundColor: formatColor(theme.colors.primary, {
                format: "hexa",
                alpha: 22,
              }),
            }}
          >
            <Typography level="body-xs" weight={600}>
              {t("onboarding.flow.previewing")}
            </Typography>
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
              onPress={() => onExitPreview?.()}
            >
              {t("onboarding.flow.backToSettings")}
            </Button>
          </Box>
        )}

        <Pressable
          style={[
            styles.stage,
            { backgroundColor: backdrop, paddingBottom: chromeInset },
          ]}
          disabled={!splashVisible}
          accessible={false}
          onPress={() => setSplashVisible(false)}
        >
          {bannerUrl ? (
            <Image
              source={{ uri: bannerUrl }}
              blurRadius={40}
              style={[StyleSheet.absoluteFill, { opacity: 0.7 }]}
              accessibilityIgnoresInvertColors
            />
          ) : null}

          {splashVisible ? (
            <Animated.View
              entering={reducedMotion ? undefined : FadeInDown.duration(500)}
              style={styles.splash}
            >
              <Box px={3} style={{ alignItems: "center" }}>
                <SpaceIcon space={space} size={SPLASH_ICON_SIZE} />
                <Box gap={1} mt={3} style={{ alignItems: "center" }}>
                  <Typography level="body-lg" style={{ textAlign: "center" }}>
                    {t("onboarding.flow.welcome", { name: space.name })}
                  </Typography>
                  <Typography
                    level="h4"
                    weight={700}
                    style={{ textAlign: "center" }}
                  >
                    {t("onboarding.flow.splashTitle")}
                  </Typography>
                </Box>
              </Box>
            </Animated.View>
          ) : (
            <Animated.View
              entering={reducedMotion ? undefined : FadeInDown.duration(400)}
              style={styles.cardSlot}
            >
              <Box p={2} style={styles.cardFrame}>
                <Paper elevation={4} style={styles.card}>
                  <ScrollView
                    style={styles.cardScroll}
                    contentContainerStyle={styles.cardContent}
                    keyboardShouldPersistTaps="handled"
                  >
                    <Box gap={3} px={3} pt={4} pb={3}>
                      {onRulesStep ? (
                        <>
                          <Box gap={0.5}>
                            {progress}
                            <Typography level="h5" weight={700}>
                              {t("rules.stepTitle")}
                            </Typography>
                            <Typography level="body-sm" textColor="secondary">
                              {t("rules.stepBody")}
                            </Typography>
                          </Box>
                          <SpaceRulesList rules={rulesData?.rules ?? []} />
                          <Checkbox
                            checked={agreedToRules}
                            disabled={finishing}
                            label={t("rules.agree")}
                            onChange={() =>
                              setAgreedToRules((current) => !current)
                            }
                          />
                        </>
                      ) : prompt ? (
                        <>
                          <Box gap={0.5}>
                            {progress}
                            <Typography level="h5" weight={700}>
                              {prompt.title}
                            </Typography>
                          </Box>
                          <OnboardingPromptAnswers
                            key={prompt.id}
                            prompt={{
                              ...prompt,
                              options: prompt.options.map((option) => ({
                                ...option,
                                key: option.id,
                              })),
                            }}
                            selected={promptAnswers}
                            disabled={finishing}
                            onChange={(selected) =>
                              session.setAnswer(prompt.id, selected)
                            }
                          />
                        </>
                      ) : (
                        <Box gap={0.5}>
                          <Typography level="h5" weight={700}>
                            {t("onboarding.flow.welcome", { name: space.name })}
                          </Typography>
                          <Typography level="body-md" textColor="muted">
                            {space.description?.trim() ||
                              t("onboarding.flow.welcomeDescription")}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </ScrollView>

                  <Box
                    gap={1.5}
                    px={2.5}
                    py={2}
                    style={{
                      backgroundColor: formatColor(theme.colors.neutral, {
                        format: "hexa",
                        alpha: 8,
                      }),
                    }}
                  >
                    {hint ? (
                      <Typography
                        level="body-xs"
                        textColor="muted"
                        style={{ textAlign: "center" }}
                      >
                        {hint}
                      </Typography>
                    ) : null}
                    <Box flexDirection="row" alignItems="center" gap={1.5}>
                      <Box style={{ flex: 1, flexDirection: "row" }}>
                        {stepIndex > 0 && (
                          <Button
                            variant="outlined"
                            color="neutral"
                            disabled={finishing}
                            startDecorator={
                              <ArrowLeftIcon
                                size={16}
                                weight="bold"
                                color={theme.typography.colors.primary}
                              />
                            }
                            onPress={() => session.setStep(stepIndex - 1)}
                          >
                            {t("common:back")}
                          </Button>
                        )}
                      </Box>
                      <Button
                        color={hasAnswer ? "primary" : "neutral"}
                        variant={hasAnswer ? "solid" : "outlined"}
                        loading={finishing}
                        disabled={!canContinue || finishing}
                        endDecorator={
                          isLast ? undefined : (
                            <ArrowRightIcon
                              size={16}
                              weight="bold"
                              color={theme.typography.colors.primary}
                            />
                          )
                        }
                        onPress={goNext}
                      >
                        {nextLabel}
                      </Button>
                    </Box>
                  </Box>
                </Paper>
              </Box>
            </Animated.View>
          )}
        </Pressable>
      </Screen>
    );
  },
);

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  splash: {
    alignItems: "center",
  },
  cardSlot: {
    alignSelf: "stretch",
    maxHeight: "100%",
  },
  cardFrame: {
    maxHeight: "100%",
  },
  card: {
    maxHeight: "100%",
    borderRadius: 12,
    overflow: "hidden",
  },
  cardScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  cardContent: {
    flexGrow: 0,
  },
});
