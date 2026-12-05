import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { Typography } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { OnboardingStepLayout } from "../OnboardingStepLayout";
import { OnboardingField } from "./OnboardingField";

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

export const VerifyStep = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [newEmail, setNewEmail] = useState<string | null>(null);
  const isVerified = app.account?.flags.has("Verified") ?? false;

  useEffect(() => {
    if (cooldown === 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const { mutate: sendCode, isPending: isSending } = useMutation({
    mutationFn: () => app.rest.post("/@me/send-email-code"),
    onSuccess: () => {
      setError(null);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    },
    onError: (sendError) =>
      setError(formatRestError(sendError, t("onboarding.saveFailed"))),
  });

  const verify = async () => {
    if (isVerified) return true;
    try {
      await app.rest.post("/@me/verify-email", { code });
      return true;
    } catch (verifyError) {
      setError(formatRestError(verifyError, t("onboarding.saveFailed")));
      return false;
    }
  };

  const { mutate: changeEmail, isPending: isChangingEmail } = useMutation({
    mutationFn: (email: string) =>
      app.rest.post("/@me/change-email-unverified", { email }),
    onSuccess: () => {
      setError(null);
      setCode("");
      setCooldown(0);
      setNewEmail(null);
    },
    onError: (changeError) =>
      setError(formatRestError(changeError, t("onboarding.saveFailed"))),
  });

  const submitEmail = () => {
    if (newEmail?.trim() && !isChangingEmail) changeEmail(newEmail.trim());
  };

  return (
    <OnboardingStepLayout
      title={t("onboarding.steps.verify.title")}
      description={t("onboarding.steps.verify.description", {
        email: app.account?.email,
      })}
      canSave={isVerified || (newEmail === null && code.length === CODE_LENGTH)}
      onSave={verify}
    >
      {isVerified ? (
        <Typography color="success" variant="plain">
          {t("onboarding.steps.verify.done")}
        </Typography>
      ) : newEmail !== null ? (
        <View style={styles.group}>
          <OnboardingField
            label={t("account.newEmail")}
            value={newEmail}
            error={error}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            returnKeyType="done"
            onSubmitEditing={submitEmail}
            onChangeText={(value) => {
              setError(null);
              setNewEmail(value);
            }}
          />
          <View style={styles.row}>
            <Button
              variant="soft"
              loading={isChangingEmail}
              disabled={isChangingEmail || !newEmail.trim()}
              onPress={submitEmail}
            >
              {t("account.changeEmail")}
            </Button>
            <Button
              variant="plain"
              disabled={isChangingEmail}
              onPress={() => {
                setError(null);
                setNewEmail(null);
              }}
            >
              {tCommon("cancel")}
            </Button>
          </View>
        </View>
      ) : (
        <View style={styles.group}>
          <OnboardingField
            label={t("account.verificationCode")}
            value={code}
            error={error}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            onChangeText={(value) => {
              setError(null);
              setCode(value.replace(/\D/g, "").slice(0, CODE_LENGTH));
            }}
          />
          <Button
            variant="soft"
            loading={isSending}
            disabled={isSending || cooldown > 0}
            onPress={() => sendCode()}
          >
            {cooldown > 0
              ? t("onboarding.steps.verify.sendAgain", { seconds: cooldown })
              : t("account.sendVerificationCode")}
          </Button>
          <Typography
            level="body-sm"
            accessibilityRole="link"
            color="info"
            variant="plain"
            onPress={() => {
              setError(null);
              setNewEmail("");
            }}
          >
            {t("onboarding.steps.verify.wrongEmail")}
          </Typography>
        </View>
      )}
    </OnboardingStepLayout>
  );
});

const styles = StyleSheet.create({
  group: {
    gap: 16,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
});
