import { Button } from "@components/Button";
import { AppKeyboardAvoidingView } from "@components/Keyboard";
import { OnboardingContext } from "@components/Onboarding/Onboarding.context";
import { OnboardingProgress } from "@components/Onboarding/OnboardingProgress";
import {
  requestProfileNudge,
  setProfileNudgePending,
} from "@components/Onboarding/profileNudgeState";
import { LookStep } from "@components/Onboarding/steps/LookStep";
import { PrivacyStep } from "@components/Onboarding/steps/PrivacyStep";
import { ProfileStep } from "@components/Onboarding/steps/ProfileStep";
import { SpacesStep } from "@components/Onboarding/steps/SpacesStep";
import { VerifyStep } from "@components/Onboarding/steps/VerifyStep";
import { Screen } from "@components/Screen/Screen";
import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useAppStore } from "@hooks/useStores";
import { ONBOARDING_STEPS, type OnboardingStep } from "@mutualzz/types";
import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInLeft, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const STEP_TRANSITION_MS = 150;

const stepComponents: Record<OnboardingStep, ComponentType> = {
  verify: VerifyStep,
  profile: ProfileStep,
  look: LookStep,
  spaces: SpacesStep,
  privacy: PrivacyStep,
};

const OnboardingScreen = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const prefersReducedMotion = usePrefersReducedMotion();
  const { again } = useLocalSearchParams<{ again?: string }>();
  const [isRerun] = useState(() => again === "true" && !app.needsOnboarding);
  const [steps] = useState(() =>
    ONBOARDING_STEPS.filter(
      (step) => step !== "verify" || !app.account?.flags.has("Verified"),
    ),
  );
  const [stepIndex, setStepIndex] = useState(() =>
    Math.max(
      0,
      steps.findIndex((step) => step === app.settings?.onboardingStep),
    ),
  );
  const [direction, setDirection] = useState(1);
  const [isMoving, setIsMoving] = useState(false);
  const exitedRef = useRef(false);

  const leave = () => {
    if (exitedRef.current) return;
    exitedRef.current = true;

    if (isRerun) {
      if (router.canGoBack()) router.back();
      else router.replace("/");
      return;
    }

    if (app.pendingBotInvite) {
      app.setOnboardingSpace(null);
      router.replace("/");
      return;
    }

    const spaceId = app.onboardingSpaceId ?? app.spaces.positioned[0]?.id;
    app.setOnboardingSpace(null);
    const space = spaceId ? app.spaces.get(spaceId) : undefined;
    if (!space) {
      router.replace("/(tabs)/feed" as Href);
      return;
    }

    app.spaces.setActive(space.id);
    const channel = app.channels.getFirstNavigableChannel(space.id);
    if (channel) {
      app.channels.setActive(channel.id);
      router.replace(`/spaces/channel/${channel.id}` as Href);
      return;
    }
    router.replace(`/spaces/${space.id}` as Href);
  };

  const shouldExit = !isRerun && !app.needsOnboarding;

  useEffect(() => {
    if (shouldExit) leave();
  });

  useEffect(() => {
    if (isRerun) app.spaces.unsetActive();
  }, [app, isRerun]);

  const nudgeProfileSetup = async () => {
    const userId = app.account?.id;
    const profile = userId
      ? await app.profiles.resolve(userId, true).catch(() => undefined)
      : undefined;
    if (!profile || profile.configured) {
      setProfileNudgePending(false);
      return;
    }
    requestProfileNudge();
  };

  const moveTo = async (nextStep: OnboardingStep | null) => {
    if (isMoving) return;
    const isFinishing = nextStep === null;

    if (!isRerun) {
      if (isFinishing) setProfileNudgePending(true);
      setIsMoving(true);
      const saved = await app.gateway.updateOnboarding(nextStep);
      setIsMoving(false);
      if (!saved) {
        if (isFinishing) setProfileNudgePending(false);
        app.toasts.error(t("onboarding.saveFailed"));
        return;
      }
    }

    if (isFinishing) {
      if (!isRerun) void nudgeProfileSetup();
      leave();
      return;
    }

    const nextIndex = steps.indexOf(nextStep);
    setDirection(nextIndex > stepIndex ? 1 : -1);
    setStepIndex(nextIndex);
  };

  if (shouldExit) return null;

  const currentStep = steps[stepIndex];
  const StepComponent = stepComponents[currentStep];
  const entering = prefersReducedMotion
    ? undefined
    : (direction > 0 ? FadeInRight : FadeInLeft).duration(STEP_TRANSITION_MS);

  return (
    <OnboardingContext.Provider
      value={{
        isFirstStep: stepIndex === 0,
        isLastStep: stepIndex === steps.length - 1,
        isMoving,
        goBack: () => void moveTo(steps[stepIndex - 1]),
        goNext: () => void moveTo(steps[stepIndex + 1] ?? null),
      }}
    >
      <Screen safeTop style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.progress}>
            <OnboardingProgress
              steps={isRerun ? steps : ["account", ...steps]}
              current={currentStep}
            />
          </View>
          <Button
            size="sm"
            variant="plain"
            disabled={isMoving}
            onPress={() => void moveTo(null)}
          >
            {isRerun ? tCommon("close") : t("onboarding.finishLater")}
          </Button>
        </View>
        <AppKeyboardAvoidingView style={{ paddingBottom: insets.bottom }}>
          <Animated.View
            key={currentStep}
            entering={entering}
            style={styles.step}
          >
            <StepComponent />
          </Animated.View>
        </AppKeyboardAvoidingView>
      </Screen>
    </OnboardingContext.Provider>
  );
});

export default function OnboardingRoute() {
  return (
    <SheetHostBootstrap id="onboarding" priority={1}>
      <OnboardingScreen />
    </SheetHostBootstrap>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 20,
    paddingRight: 8,
    paddingTop: 8,
  },
  progress: {
    flex: 1,
    minWidth: 0,
  },
  step: {
    flex: 1,
  },
});
