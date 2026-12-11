import { Button } from "@components/Button";
import { LanguageSelect } from "@components/Onboarding/LanguageSelect";
import { LegalConsent } from "@components/Onboarding/LegalConsent";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingHeading } from "@components/Onboarding/OnboardingHeading";
import { OnboardingProgress } from "@components/Onboarding/OnboardingProgress";
import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { useAppStore } from "@hooks/useStores";
import { type HttpException, ONBOARDING_STEPS } from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { getOAuthVerifier, takeOAuthVerifier } from "@utils/oauthVerifier";

const RegisterDiscordRoute = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const router = useRouter();
  const { pending = "" } = useLocalSearchParams<{ pending?: string }>();
  const [verifier] = useState(() => getOAuthVerifier(pending));
  const [username, setUsername] = useState("");
  const [globalName, setGlobalName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      app.rest.post<{ token: string }>("auth/discord/complete", {
        pendingId: pending,
        verifier,
        username,
        globalName: globalName || undefined,
        dateOfBirth,
      }),
    onSuccess: ({ token }) => {
      takeOAuthVerifier(pending);
      app.setToken(token);
      router.replace("/");
    },
    onError: (err: HttpException) => setError(err.message),
  });

  if (!pending || !verifier) {
    return (
      <Box
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Typography>{t("discordAuth.invalidCallback")}</Typography>
      </Box>
    );
  }

  return (
    <SheetHostBootstrap id="auth" priority={1}>
      <OnboardingFrame
        header={
          <OnboardingProgress
            steps={[
              "account",
              ...ONBOARDING_STEPS.filter((step) => step !== "verify"),
            ]}
            current="account"
          />
        }
        footer={<LanguageSelect />}
      >
        <Box style={{ gap: 20 }}>
          <OnboardingHeading
            title={t("discordAuth.completeTitle")}
            description={t("discordAuth.completeDescription")}
          />
          <Box style={{ gap: 12 }}>
            <Box style={{ gap: 4 }}>
              <Typography level="body-sm" weight={500}>
                {t("discordAuth.username")}
              </Typography>
              <InputDefault
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                fullWidth
              />
            </Box>
            <Box style={{ gap: 4 }}>
              <Typography level="body-sm" weight={500}>
                {t("discordAuth.displayName")}
              </Typography>
              <InputDefault
                value={globalName}
                onChangeText={setGlobalName}
                fullWidth
              />
            </Box>
            <Box style={{ gap: 4 }}>
              <Typography level="body-sm" weight={500}>
                {t("discordAuth.dateOfBirth")}
              </Typography>
              <InputDefault
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder={t("discordAuth.dateOfBirthPlaceholder")}
                fullWidth
              />
            </Box>
            {error && (
              <Typography color="danger" level="body-sm">
                {error}
              </Typography>
            )}
            <Button
              disabled={isPending || !username || !dateOfBirth}
              onPress={() => mutate()}
            >
              {t("discordAuth.finishSignup")}
            </Button>
            <LegalConsent />
          </Box>
        </Box>
      </OnboardingFrame>
    </SheetHostBootstrap>
  );
};

export default observer(RegisterDiscordRoute);
