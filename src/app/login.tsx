import { Button } from "@components/Button";
import { LanguageSelect } from "@components/Onboarding/LanguageSelect";
import { OnboardingFrame } from "@components/Onboarding/OnboardingFrame";
import { OnboardingHeading } from "@components/Onboarding/OnboardingHeading";
import { OrDivider } from "@components/Onboarding/OrDivider";
import { SheetHostBootstrap } from "@components/SheetHost/SheetHostBootstrap";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import {
  Box,
  InputDefault,
  InputPassword,
  type InputPasswordProps,
  type InputRootProps,
  Typography,
} from "@mutualzz/ui-native";
import { emailRegex } from "@mutualzz/validators";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { forwardRef, useRef, useState } from "react";
import type { TextInput } from "react-native";
import { Pressable, Linking } from "react-native";
import { useTranslation } from "react-i18next";
import { DiscordLogoIcon } from "phosphor-react-native";
import { type OAuthStart, rememberOAuthVerifier } from "@utils/oauthVerifier";

const InputWithLabel = forwardRef<
  TextInput,
  InputRootProps &
    InputPasswordProps & {
      label: string;
      apiError?: string | null;
      required?: boolean;
    }
>(({ label, apiError, type, ...props }, ref) => (
  <Box style={{ width: "100%", flexDirection: "column", gap: 8 }}>
    <Typography level="body-sm" weight={500}>
      {label}{" "}
      {props.required && (
        <Typography variant="plain" color="danger">
          *
        </Typography>
      )}
    </Typography>
    {type === "password" ? (
      <InputPassword {...props} ref={ref} fullWidth />
    ) : (
      <InputDefault autoCapitalize="none" {...props} ref={ref} fullWidth />
    )}
    {apiError && (
      <Typography
        variant="plain"
        color="danger"
        level="body-sm"
        accessibilityLiveRegion="polite"
      >
        {apiError}
      </Typography>
    )}
  </Box>
));
InputWithLabel.displayName = "InputWithLabel";

const Login = () => {
  const { t } = useTranslation("auth");
  const { t: ts } = useTranslation("settings");
  const app = useAppStore();
  const [error, setError] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  const router = useRouter();

  const { mutate: login, isPending } = useMutation({
    mutationFn: async (values: {
      usernameOrEmail: string;
      password: string;
    }) => {
      const requestBody: Record<string, string | undefined> = {
        password: values.password,
      };

      if (emailRegex.test(values.usernameOrEmail))
        requestBody.email = values.usernameOrEmail;
      else requestBody.username = values.usernameOrEmail;

      return app.rest.post<
        { token: string; deletionCancelled?: boolean },
        typeof requestBody
      >("auth/login", requestBody);
    },
    onSuccess: ({ token, deletionCancelled }) => {
      app.setToken(token);
      if (deletionCancelled) app.toasts.success(t("login.deletionCancelled"));
    },
    onError: (err: HttpException) => {
      setError(err.message);
    },
  });

  const { mutate: forgotPassword, isPending: forgettingPassword } = useMutation(
    {
      mutationKey: ["forgot-password"],
      mutationFn: async (usernameOrEmail: string) => {
        const requestBody: Record<string, string> = {};
        if (emailRegex.test(usernameOrEmail)) {
          requestBody.email = usernameOrEmail;
        } else {
          requestBody.username = usernameOrEmail;
        }
        return app.rest.post("auth/forgot-password", requestBody);
      },
      onSuccess: () => {
        setForgotError(null);
        setForgotSent(true);
      },
      onError: (err: HttpException) => {
        setForgotError(err.message);
      },
    },
  );

  const Form = useForm({
    defaultValues: {
      usernameOrEmail: "",
      password: "",
    },
    onSubmit: ({ value }) => {
      login(value);
    },
  });

  if (app.token) return <Redirect href="/" />;

  const space = app.joiningSpace;

  return (
    <SheetHostBootstrap id="auth" priority={1}>
      <OnboardingFrame footer={<LanguageSelect />}>
        <Box style={{ gap: 20, alignItems: "center", width: "100%" }}>
          <Box style={{ gap: 8, alignItems: "center", width: "100%" }}>
            <OnboardingHeading title={t("login.title")} />
            {space && (
              <Box
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                  justifyContent: "center",
                }}
              >
                <Typography level="body-sm" style={{ textAlign: "center" }}>
                  {t("login.inviteContext")}
                </Typography>
                <SpaceIcon size={36} space={space} />
                <Typography level="body-sm" style={{ textAlign: "center" }}>
                  {space.name}
                </Typography>
              </Box>
            )}
          </Box>

          {forgotSent ? (
            <Typography level="body-sm" style={{ textAlign: "center" }}>
              {t("forgotPassword.messageShort")}
            </Typography>
          ) : (
            <Box style={{ flexDirection: "column", gap: 12, width: "100%" }}>
              <Form.Field
                name="usernameOrEmail"
                children={(field) => (
                  <InputWithLabel
                    label={t("login.usernameOrEmail")}
                    apiError={forgotError}
                    onChangeText={field.handleChange}
                    onBlur={field.handleBlur}
                    value={field.state.value}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    required
                    testID="login-username"
                  />
                )}
              />
              <Form.Field
                name="password"
                children={(field) => (
                  <Box style={{ gap: 8, width: "100%" }}>
                    <InputWithLabel
                      ref={passwordRef}
                      label={t("login.password")}
                      type="password"
                      apiError={error}
                      onChangeText={field.handleChange}
                      onBlur={field.handleBlur}
                      value={field.state.value}
                      returnKeyType="done"
                      onSubmitEditing={() => Form.handleSubmit()}
                      required
                      testID="login-password"
                    />
                    <Pressable
                      disabled={forgettingPassword}
                      onPress={() => {
                        const usernameOrEmail =
                          Form.getFieldValue("usernameOrEmail");

                        if (!usernameOrEmail) {
                          setForgotError(t("forgotPassword.usernameRequired"));
                          return;
                        }

                        forgotPassword(usernameOrEmail);
                      }}
                    >
                      <Typography color="info" variant="plain" level="body-sm">
                        {t("login.forgotPassword")}
                      </Typography>
                    </Pressable>
                  </Box>
                )}
              />
              <Form.Subscribe
                selector={(state) => [state.isSubmitting]}
                children={([isSubmitting]) => (
                  <Button
                    fullWidth
                    color="success"
                    onPress={Form.handleSubmit}
                    disabled={isSubmitting || isPending}
                    style={{ marginTop: 8 }}
                    testID="login-submit"
                    accessibilityLabel="login-submit"
                  >
                    {isSubmitting
                      ? t("actions.submitting")
                      : t("actions.login")}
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
            </Box>
          )}

          <Pressable onPress={() => router.replace("/register")}>
            <Typography>
              {t("login.noAccount")}{" "}
              <Typography color="info" variant="plain">
                {t("actions.register")}
              </Typography>
            </Typography>
          </Pressable>
        </Box>
      </OnboardingFrame>
    </SheetHostBootstrap>
  );
};

export default observer(Login);
