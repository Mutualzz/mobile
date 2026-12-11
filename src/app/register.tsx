import { Button } from "@components/Button";
import { DOBInput } from "@components/DOBInput";
import { LanguageSelect } from "@components/Onboarding/LanguageSelect";
import { LegalConsent } from "@components/Onboarding/LegalConsent";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingHeading } from "@components/Onboarding/OnboardingHeading";
import { OnboardingProgress } from "@components/Onboarding/OnboardingProgress";
import { OrDivider } from "@components/Onboarding/OrDivider";
import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { SheetField } from "@components/Sheet/SheetField";
import { useAppStore } from "@hooks/useStores";
import { type HttpException, ONBOARDING_STEPS } from "@mutualzz/types";
import { IconButton } from "@components/IconButton";
import { Box, Typography } from "@mutualzz/ui-native";
import { validateRegister } from "@mutualzz/validators";
import { type AnyFieldApi, revalidateLogic } from "@tanstack/form-core";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Redirect, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useRef, useState } from "react";
import type { TextInput } from "react-native";
import { Pressable, Linking } from "react-native";
import { useTranslation } from "react-i18next";
import { DiscordLogoIcon } from "phosphor-react-native";
import { type OAuthStart, rememberOAuthVerifier } from "@utils/oauthVerifier";

interface ApiErrors {
  email?: string;
  globalName?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
  dateOfBirth?: string;
}

const fieldError = (field: AnyFieldApi, apiErrors: ApiErrors) => {
  const validationError =
    !field.state.meta.isValid && field.state.meta.isTouched
      ? field.state.meta.errors[0]?.message
      : undefined;
  return validationError ?? apiErrors[field.name as keyof ApiErrors];
};

const Register = () => {
  const { t } = useTranslation("auth");
  const { t: ts } = useTranslation("settings");
  const app = useAppStore();
  const router = useRouter();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [apiErrors, setApiErrors] = useState<ApiErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const usernameRef = useRef<TextInput>(null);
  const globalNameRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const { mutate: register, isPending } = useMutation({
    mutationFn: async (values: any) =>
      app.rest.post<any, { token: string }>("auth/register", values),
    onMutate: () => {
      setApiErrors({});
      setGeneralError(null);
    },
    onSuccess: ({ token }) => {
      app.setToken(token);
    },
    onError: (error: Error & { errors?: HttpException["errors"] }) => {
      const errors: ApiErrors = {};
      error.errors?.forEach((apiFieldError) => {
        errors[apiFieldError.path as keyof ApiErrors] = apiFieldError.message;
      });
      setApiErrors(errors);
      setGeneralError(Object.keys(errors).length > 0 ? null : error.message);
    },
  });

  const Form = useForm({
    defaultValues: {
      email: "",
      globalName: undefined as string | undefined,
      username: "",
      password: "",
      confirmPassword: "",
      dateOfBirth: dayjs().subtract(13, "year").toDate(),
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: validateRegister as any, // TypeScript workaround for dynamic validation
    },
    onSubmit: ({ value }) => {
      register(value);
    },
  });

  if (app.token) return <Redirect href="/" />;

  return (
    <SheetHostBootstrap id="auth" priority={1}>
      <OnboardingFrame
        header={
          <OnboardingProgress
            steps={["account", ...ONBOARDING_STEPS]}
            current="account"
          />
        }
        footer={<LanguageSelect />}
      >
        <Box style={{ gap: 20, alignItems: "center", width: "100%" }}>
          <OnboardingHeading title={t("register.title")} />
          <Box
            style={{
              flexDirection: "column",
              gap: 8,
              width: "100%",
            }}
          >
            <Form.Field
              name="email"
              children={(field) => (
                <SheetField
                  error={fieldError(field, apiErrors)}
                  label={t("register.email")}
                  onChangeText={field.handleChange}
                  onBlur={field.handleBlur}
                  value={field.state.value}
                  inputMode="email"
                  returnKeyType="next"
                  onSubmitEditing={() => usernameRef.current?.focus()}
                  endDecorator={
                    <IconButton
                      padding={0}
                      size="sm"
                      onPress={() => field.handleChange("")}
                      variant="plain"
                      hitSlop={8}
                    >
                      X
                    </IconButton>
                  }
                  required
                />
              )}
            />
            <Form.Field
              name="username"
              children={(field) => (
                <SheetField
                  ref={usernameRef}
                  error={fieldError(field, apiErrors)}
                  label={t("register.username")}
                  required
                  onChangeText={field.handleChange}
                  onBlur={field.handleBlur}
                  value={field.state.value}
                  returnKeyType="next"
                  onSubmitEditing={() => globalNameRef.current?.focus()}
                  endDecorator={
                    <IconButton
                      padding={0}
                      size="sm"
                      onPress={() => field.handleChange("")}
                      variant="plain"
                      hitSlop={8}
                    >
                      X
                    </IconButton>
                  }
                />
              )}
            />
            <Form.Field
              name="globalName"
              children={(field) => (
                <SheetField
                  ref={globalNameRef}
                  error={fieldError(field, apiErrors)}
                  label={t("register.displayName")}
                  autoCapitalize="words"
                  onChangeText={(text) =>
                    field.handleChange(text.length > 0 ? text : undefined)
                  }
                  onBlur={field.handleBlur}
                  value={field.state.value ?? ""}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  endDecorator={
                    <IconButton
                      padding={0}
                      size="sm"
                      onPress={() => field.handleChange("")}
                      variant="plain"
                      hitSlop={8}
                    >
                      X
                    </IconButton>
                  }
                />
              )}
            />
            <Form.Field
              name="password"
              children={(field) => (
                <SheetField
                  ref={passwordRef}
                  error={fieldError(field, apiErrors)}
                  label={t("register.password")}
                  type="password"
                  onChangeText={field.handleChange}
                  onBlur={field.handleBlur}
                  value={field.state.value}
                  visible={passwordVisible}
                  onTogglePassword={() => setPasswordVisible((prev) => !prev)}
                  returnKeyType="next"
                  onSubmitEditing={() => confirmPasswordRef.current?.focus()}
                  required
                />
              )}
            />
            <Form.Field
              name="confirmPassword"
              children={(field) => (
                <SheetField
                  ref={confirmPasswordRef}
                  error={fieldError(field, apiErrors)}
                  label={t("register.confirmPassword")}
                  type="password"
                  onChangeText={field.handleChange}
                  onBlur={field.handleBlur}
                  value={field.state.value}
                  visible={passwordVisible}
                  onTogglePassword={() => setPasswordVisible((prev) => !prev)}
                  returnKeyType="done"
                  required
                />
              )}
            />
            <Form.Field
              name="dateOfBirth"
              children={(field) => (
                <DOBInput
                  apiErrors={apiErrors}
                  field={field}
                  label={t("register.dateOfBirth")}
                  required
                />
              )}
            />
            {generalError && (
              <Typography
                variant="plain"
                color="danger"
                level="body-sm"
                accessibilityLiveRegion="polite"
              >
                {generalError}
              </Typography>
            )}
            <Form.Subscribe
              selector={(state) => [state.isSubmitting]}
              children={([isSubmitting]) => (
                <Button
                  fullWidth
                  color="success"
                  onPress={Form.handleSubmit}
                  disabled={isSubmitting || isPending}
                  style={{ marginTop: 8 }}
                >
                  {isSubmitting
                    ? t("actions.submitting")
                    : t("actions.createAccount")}
                </Button>
              )}
            />
            <OrDivider label={t("onboarding.joinSpace.or")} />
            <Button
              fullWidth
              variant="soft"
              startDecorator={<DiscordLogoIcon weight="fill" />}
              onPress={() => {
                void app.rest
                  .get<OAuthStart>("auth/discord/url?client=mobile&verify=1")
                  .then(({ url, state, verifier }) => {
                    rememberOAuthVerifier(state, verifier);
                    return Linking.openURL(url);
                  });
              }}
            >
              {ts("discord.continueWithDiscord")}
            </Button>
            <LegalConsent />
          </Box>
          <Pressable onPress={() => router.replace("/login")}>
            <Typography>
              {t("register.hasAccount")}{" "}
              <Typography color="info" variant="plain">
                {t("actions.login")}
              </Typography>
            </Typography>
          </Pressable>
        </Box>
      </OnboardingFrame>
    </SheetHostBootstrap>
  );
};

export default observer(Register);
