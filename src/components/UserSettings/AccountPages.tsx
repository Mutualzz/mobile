import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

type FieldErrors = Record<string, string | undefined>;

function collectFieldErrors(exception: HttpException): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const fieldError of exception.errors ?? []) {
    fieldErrors[fieldError.path] = fieldError.message;
  }
  return fieldErrors;
}

const EmailVerifyPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { mutate: verify, isPending } = useMutation({
    mutationKey: ["verify-email", app.account?.id],
    mutationFn: () => app.rest.post("/@me/verify-email", { code }),
    onSuccess: () => void page.close(),
    onError: (exception: HttpException) => setError(exception.message),
  });

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("account.verify")}
          pending={isPending}
          onPress={() => verify()}
        />
      }
    >
      <View style={styles.body}>
        <SheetField
          label={t("account.code")}
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          autoFocus
        />
        {error ? (
          <Typography
            level="body-sm"
            color="danger"
            variant="plain"
            accessibilityLiveRegion="polite"
          >
            {error}
          </Typography>
        ) : null}
      </View>
    </SheetPage>
  );
});

const EmailChangePage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const needsCode = app.account?.flags.has("Verified") ?? false;

  const { mutate: changeEmail, isPending } = useMutation({
    mutationKey: ["change-email", app.account?.id],
    mutationFn: () =>
      needsCode
        ? app.rest.post("/@me/change-email", { code, email })
        : app.rest.post("/@me/change-email-unverified", { email }),
    onSuccess: () => void page.close(),
    onError: (exception: HttpException) =>
      setErrors(collectFieldErrors(exception)),
  });

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("account.confirm")}
          pending={isPending}
          onPress={() => changeEmail()}
        />
      }
    >
      <View style={styles.body}>
        {needsCode ? (
          <SheetField
            label={t("account.code")}
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            error={errors.code}
            autoFocus
          />
        ) : null}
        <SheetField
          label={t("account.newEmail")}
          value={email}
          onChangeText={setEmail}
          autoCorrect={false}
          keyboardType="email-address"
          error={errors.email}
          autoFocus={!needsCode}
        />
      </View>
    </SheetPage>
  );
});

const UsernameChangePage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  const { mutate: changeUsername, isPending } = useMutation({
    mutationKey: ["change-username", app.account?.id],
    mutationFn: () =>
      app.rest.post("/@me/change-username", { username, password }),
    onSuccess: () => void page.close(),
    onError: (exception: HttpException) =>
      setErrors(collectFieldErrors(exception)),
  });

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("account.change")}
          pending={isPending}
          onPress={() => changeUsername()}
        />
      }
    >
      <View style={styles.body}>
        <SheetField
          label={t("account.newUsername")}
          value={username}
          onChangeText={setUsername}
          autoCorrect={false}
          error={errors.username}
          autoFocus
        />
        <SheetField
          type="password"
          label={t("account.currentPasswordShort")}
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.password}
        />
      </View>
    </SheetPage>
  );
});

const ChangePasswordPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  const { mutate: changePassword, isPending } = useMutation({
    mutationKey: ["change-password", app.account?.id],
    mutationFn: () =>
      app.rest.post("/@me/change-password", {
        currentPassword,
        newPassword,
        confirmNewPassword,
      }),
    onSuccess: async () => {
      await page.close();
      app.toasts.success(t("account.changePasswordSuccess"));
    },
    onError: (exception: HttpException) =>
      setErrors((previous) => ({
        ...previous,
        ...collectFieldErrors(exception),
      })),
  });

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("account.change")}
          pending={isPending}
          onPress={() => changePassword()}
        />
      }
    >
      <View style={styles.body}>
        <SheetField
          type="password"
          label={t("account.currentPassword")}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.currentPassword}
          autoFocus
        />
        <SheetField
          type="password"
          label={t("account.newPassword")}
          value={newPassword}
          onChangeText={setNewPassword}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.newPassword}
        />
        <SheetField
          type="password"
          label={t("account.confirmNewPassword")}
          value={confirmNewPassword}
          onChangeText={setConfirmNewPassword}
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.confirmNewPassword}
        />
      </View>
    </SheetPage>
  );
});

const DeleteAccountPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const page = useSheetPage();
  const [confirmUsername, setConfirmUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const username = app.account?.username ?? "";
  const normalizedUsername = confirmUsername.trim().toLowerCase();

  const { mutate: deleteAccount, isPending } = useMutation({
    mutationKey: ["delete-account", app.account?.id],
    mutationFn: () =>
      app.rest.post("/@me/delete", {
        confirmUsername: normalizedUsername,
        password,
      }),
    onSuccess: async () => {
      await page.close();
      app.logout();
    },
    onError: (exception: HttpException) => setError(exception.message),
  });

  return (
    <SheetConfirmPage
      description={t("account.deleteAccountConfirm")}
      confirmLabel={t("account.deleteAccountAction")}
      pendingLabel={t("account.deleting")}
      pending={isPending}
      confirmDisabled={normalizedUsername !== username || password.length === 0}
      error={error}
      onConfirm={() => deleteAccount()}
      onCancel={() => void page.close()}
    >
      <SheetField
        label={t("account.typeUsernameToConfirm", { username })}
        value={confirmUsername}
        onChangeText={setConfirmUsername}
        autoCorrect={false}
      />
      <SheetField
        type="password"
        label={t("account.password")}
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </SheetConfirmPage>
  );
});

export function useAccountSheets() {
  const { show } = useSheet();
  const { t } = useTranslation("settings");

  const openEmailVerify = useCallback(
    () =>
      show(<EmailVerifyPage />, {
        key: "account-email-verify",
        title: t("account.emailVerification"),
      }),
    [show, t],
  );

  const openEmailChange = useCallback(
    () =>
      show(<EmailChangePage />, {
        key: "account-email-change",
        title: t("account.confirmCurrentEmail"),
      }),
    [show, t],
  );

  const openUsernameChange = useCallback(
    () =>
      show(<UsernameChangePage />, {
        key: "account-username-change",
        title: t("account.changingUsername"),
      }),
    [show, t],
  );

  const openChangePassword = useCallback(
    () =>
      show(<ChangePasswordPage />, {
        key: "account-change-password",
        title: t("account.changePassword"),
      }),
    [show, t],
  );

  const openDeleteAccount = useCallback(
    () =>
      show(<DeleteAccountPage />, {
        key: "account-delete",
        title: t("account.deleteAccount"),
      }),
    [show, t],
  );

  return {
    openEmailVerify,
    openEmailChange,
    openUsernameChange,
    openChangePassword,
    openDeleteAccount,
  };
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
    paddingBottom: 8,
  },
});
