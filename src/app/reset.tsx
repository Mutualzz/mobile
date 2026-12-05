import { Button } from "@components/Button";
import { LanguageSelect } from "@components/Onboarding/LanguageSelect";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingHeading } from "@components/Onboarding/OnboardingHeading";
import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { useAppStore } from "@hooks/useStores";
import { type HttpException } from "@mutualzz/types";
import { Box, InputPassword, Typography } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const ResetPassword = () => {
  const { t } = useTranslation("auth");
  const app = useAppStore();
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { mutate: changePassword, isPending } = useMutation({
    mutationKey: ["reset-password", token],
    mutationFn: () =>
      app.rest.post("/auth/reset-password", {
        token,
        password,
        confirmPassword,
      }),
    onSuccess: () => {
      router.replace("/login");
    },
    onError: (err: HttpException) => {
      setError(err.message);
    },
  });

  if (!token) return <Redirect href="/login" />;

  return (
    <SheetHostBootstrap id="auth" priority={1}>
      <OnboardingFrame footer={<LanguageSelect />}>
        <Box style={{ gap: 20 }}>
          <OnboardingHeading title={t("reset.title")} />
          <Box style={{ gap: 12 }}>
            <InputPassword
              fullWidth
              placeholder={t("reset.newPasswordPlaceholder")}
              value={password}
              onChangeText={setPassword}
            />
            <InputPassword
              fullWidth
              placeholder={t("reset.confirmNewPasswordPlaceholder")}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            {error && (
              <Typography variant="plain" color="danger" level="body-sm">
                {error}
              </Typography>
            )}
            <Button
              fullWidth
              disabled={isPending || !password || !confirmPassword}
              onPress={() => changePassword()}
            >
              {t("actions.changePassword")}
            </Button>
          </Box>
        </Box>
      </OnboardingFrame>
    </SheetHostBootstrap>
  );
};

export default observer(ResetPassword);
