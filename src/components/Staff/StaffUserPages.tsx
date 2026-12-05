import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { APIPrivateUser, HttpException } from "@mutualzz/types";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

type DeleteMode = "soft" | "hard";

const RESTRICT_DURATIONS = [
  { hours: 1, key: "1h" },
  { hours: 6, key: "6h" },
  { hours: 24, key: "1d" },
  { hours: 72, key: "3d" },
  { hours: 168, key: "7d" },
  { hours: 720, key: "30d" },
] as const;

const DEFAULT_RESTRICT_HOURS = 24;

interface StaffTarget {
  userId: string;
  username: string;
}

function ReasonField({
  required,
  placeholder,
  value,
  onChange,
}: {
  required: boolean;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation("staff");
  return (
    <SheetField
      label={
        required
          ? t("user.modals.reasonRequired")
          : t("user.modals.reasonOptional")
      }
      placeholder={placeholder}
      value={value}
      onChangeText={onChange}
      autoCapitalize="sentences"
      multiline
    />
  );
}

const DisablePage = observer(
  ({
    userId,
    username,
    disable,
    onSuccess,
  }: StaffTarget & {
    disable: boolean;
    onSuccess: (user: APIPrivateUser) => void;
  }) => {
    const { t } = useTranslation("staff");
    const app = useAppStore();
    const page = useSheetPage();
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);

    const { mutate: submit, isPending } = useMutation({
      mutationKey: ["staff-disable-user", userId, disable],
      mutationFn: () =>
        app.rest.patch<APIPrivateUser>(`/staff/users/${userId}/disabled`, {
          disabled: disable,
          reason: reason.trim() || undefined,
        }),
      onSuccess: async (user) => {
        onSuccess(user);
        await page.close();
      },
      onError: (exception: HttpException) => setError(exception.message),
    });

    return (
      <SheetConfirmPage
        description={
          disable
            ? t("user.modals.disable.bodyDisable", { username })
            : t("user.modals.disable.bodyEnable", { username })
        }
        confirmLabel={
          disable
            ? t("user.modals.disable.title")
            : t("user.modals.disable.enableTitle")
        }
        pending={isPending}
        confirmDisabled={disable && !reason.trim()}
        error={error}
        onConfirm={() => submit()}
        onCancel={() => void page.close()}
      >
        <ReasonField
          required={disable}
          placeholder={
            disable
              ? t("user.modals.disable.placeholder")
              : t("user.modals.placeholderAudit")
          }
          value={reason}
          onChange={setReason}
        />
      </SheetConfirmPage>
    );
  },
);

const ForceLogoutPage = observer(
  ({
    userId,
    username,
    onSuccess,
  }: StaffTarget & { onSuccess: () => void }) => {
    const { t } = useTranslation("staff");
    const app = useAppStore();
    const page = useSheetPage();
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);

    const { mutate: submit, isPending } = useMutation({
      mutationKey: ["staff-force-logout", userId],
      mutationFn: () =>
        app.rest.post(`/staff/users/${userId}/force-logout`, {
          reason: reason.trim() || undefined,
        }),
      onSuccess: async () => {
        onSuccess();
        await page.close();
      },
      onError: (exception: HttpException) => setError(exception.message),
    });

    return (
      <SheetConfirmPage
        description={t("user.modals.forceLogout.body", { username })}
        confirmLabel={t("user.modals.forceLogout.title")}
        pending={isPending}
        error={error}
        onConfirm={() => submit()}
        onCancel={() => void page.close()}
      >
        <ReasonField
          required={false}
          placeholder={t("user.modals.placeholderAudit")}
          value={reason}
          onChange={setReason}
        />
      </SheetConfirmPage>
    );
  },
);

const WarnPage = observer(
  ({
    userId,
    username,
    onSuccess,
  }: StaffTarget & { onSuccess: () => void }) => {
    const { t } = useTranslation("staff");
    const app = useAppStore();
    const page = useSheetPage();
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);

    const { mutate: submit, isPending } = useMutation({
      mutationKey: ["staff-warn-user", userId],
      mutationFn: () =>
        app.rest.post<{ success: boolean; emailSent: boolean }>(
          `/staff/users/${userId}/warn`,
          { reason: reason.trim() },
        ),
      onSuccess: async (result) => {
        onSuccess();
        await page.close();
        app.toasts.success(
          result.emailSent
            ? t("user.modals.warn.toastSent")
            : t("user.modals.warn.toastEmailFailed"),
        );
      },
      onError: (exception: HttpException) => setError(exception.message),
    });

    return (
      <SheetConfirmPage
        description={t("user.modals.warn.body", { username })}
        confirmLabel={t("user.modals.warn.submit")}
        pending={isPending}
        confirmDisabled={!reason.trim()}
        error={error}
        onConfirm={() => submit()}
        onCancel={() => void page.close()}
      >
        <ReasonField
          required
          placeholder={t("user.modals.warn.placeholder")}
          value={reason}
          onChange={setReason}
        />
      </SheetConfirmPage>
    );
  },
);

const RestrictPage = observer(
  ({
    userId,
    onSuccess,
  }: StaffTarget & { onSuccess: (user: APIPrivateUser) => void }) => {
    const { t } = useTranslation("staff");
    const app = useAppStore();
    const page = useSheetPage();
    const [hours, setHours] = useState<number>(DEFAULT_RESTRICT_HOURS);
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);

    const { mutate: submit, isPending } = useMutation({
      mutationKey: ["staff-restrict-user", userId],
      mutationFn: () =>
        app.rest.patch<APIPrivateUser>(`/staff/users/${userId}/restrict`, {
          hours,
          reason: reason.trim(),
        }),
      onSuccess: async (user) => {
        onSuccess(user);
        await page.close();
      },
      onError: (exception: HttpException) => setError(exception.message),
    });

    return (
      <SheetConfirmPage
        description={t("user.modals.restrict.body")}
        confirmLabel={t("user.modals.restrict.submit")}
        pending={isPending}
        confirmDisabled={!reason.trim()}
        error={error}
        onConfirm={() => submit()}
        onCancel={() => void page.close()}
      >
        <SheetSection label={t("user.modals.restrict.duration")}>
          {RESTRICT_DURATIONS.map((duration) => (
            <SheetRow
              key={duration.key}
              label={t(`user.modals.restrict.durations.${duration.key}`)}
              selectionRole="radio"
              checked={hours === duration.hours}
              onPress={() => setHours(duration.hours)}
            />
          ))}
        </SheetSection>
        <ReasonField
          required
          placeholder={t("user.modals.restrict.placeholder")}
          value={reason}
          onChange={setReason}
        />
      </SheetConfirmPage>
    );
  },
);

const DeletePage = observer(
  ({
    userId,
    username,
    isFounder,
    allowHardDeleteOnly,
    onSoftDeleted,
    onHardDeleted,
  }: StaffTarget & {
    isFounder: boolean;
    allowHardDeleteOnly: boolean;
    onSoftDeleted: (user: APIPrivateUser) => void;
    onHardDeleted: () => void;
  }) => {
    const { t } = useTranslation("staff");
    const app = useAppStore();
    const page = useSheetPage();
    const [mode, setMode] = useState<DeleteMode>(
      allowHardDeleteOnly ? "hard" : "soft",
    );
    const [reason, setReason] = useState("");
    const [confirmUsername, setConfirmUsername] = useState("");
    const [error, setError] = useState<string | null>(null);
    const isHardDelete = mode === "hard";
    const usernameMatches =
      confirmUsername.trim().toLowerCase() === username.toLowerCase();
    const { setTitle } = page;

    useEffect(() => {
      setTitle(
        isHardDelete
          ? t("user.modals.delete.hardTitle")
          : t("user.modals.delete.softTitle"),
      );
    }, [isHardDelete, setTitle, t]);

    const { mutate: submit, isPending } = useMutation({
      mutationKey: ["staff-delete-user", userId, mode],
      mutationFn: () =>
        app.rest.post<APIPrivateUser | { success: true; hard: true }>(
          `/staff/users/${userId}/delete`,
          {
            mode,
            reason: reason.trim(),
            confirmUsername: confirmUsername.trim().toLowerCase(),
          },
        ),
      onSuccess: async (result) => {
        if ("hard" in result && result.hard) onHardDeleted();
        else onSoftDeleted(result as APIPrivateUser);
        await page.close();
      },
      onError: (exception: HttpException) => setError(exception.message),
    });

    return (
      <SheetConfirmPage
        description={
          isHardDelete
            ? t("user.modals.delete.hardBody", { username })
            : t("user.modals.delete.softBody", { username })
        }
        confirmLabel={
          isHardDelete
            ? t("user.modals.delete.hardTitle")
            : t("user.modals.delete.softTitle")
        }
        pending={isPending}
        confirmDisabled={!reason.trim() || !usernameMatches}
        error={error}
        onConfirm={() => submit()}
        onCancel={() => void page.close()}
      >
        {isFounder && !allowHardDeleteOnly ? (
          <SheetSection label={t("user.modals.delete.type")}>
            <SheetRow
              label={t("user.modals.delete.softOption")}
              selectionRole="radio"
              checked={mode === "soft"}
              onPress={() => setMode("soft")}
            />
            <SheetRow
              label={t("user.modals.delete.hardOption")}
              selectionRole="radio"
              checked={mode === "hard"}
              onPress={() => setMode("hard")}
            />
          </SheetSection>
        ) : null}
        <ReasonField
          required
          placeholder={
            isHardDelete
              ? t("user.modals.delete.placeholderHard")
              : t("user.modals.delete.placeholderSoft")
          }
          value={reason}
          onChange={setReason}
        />
        <SheetField
          label={t("user.modals.delete.confirmUsername", { username })}
          value={confirmUsername}
          onChangeText={setConfirmUsername}
          autoCorrect={false}
        />
      </SheetConfirmPage>
    );
  },
);

const SetPasswordPage = observer(({ userId, username }: StaffTarget) => {
  const { t } = useTranslation("staff");
  const app = useAppStore();
  const page = useSheetPage();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const { mutate: submit, isPending } = useMutation({
    mutationKey: ["staff-set-password", userId],
    mutationFn: () =>
      app.rest.post(`/staff/users/${userId}/password`, {
        password,
        reason: reason.trim() || undefined,
      }),
    onSuccess: async () => {
      await page.close();
      app.toasts.success(t("user.modals.setPassword.success", { username }));
    },
    onError: (exception: HttpException) => setError(exception.message),
  });

  return (
    <SheetConfirmPage
      description={t("user.modals.setPassword.body", { username })}
      confirmLabel={t("user.modals.setPassword.submit")}
      pending={isPending}
      confirmDisabled={!passwordsMatch}
      error={error}
      onConfirm={() => submit()}
      onCancel={() => void page.close()}
    >
      <SheetField
        type="password"
        label={t("user.modals.setPassword.newPassword")}
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <SheetField
        type="password"
        label={t("user.modals.setPassword.confirmPassword")}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <ReasonField
        required={false}
        placeholder={t("user.modals.placeholderAudit")}
        value={reason}
        onChange={setReason}
      />
    </SheetConfirmPage>
  );
});

export function useStaffUserSheets() {
  const { show } = useSheet();
  const { t } = useTranslation("staff");

  const openDisable = useCallback(
    (
      target: StaffTarget,
      disable: boolean,
      onSuccess: (user: APIPrivateUser) => void,
    ) =>
      show(
        <DisablePage {...target} disable={disable} onSuccess={onSuccess} />,
        {
          key: `staff-disable-${target.userId}`,
          title: disable
            ? t("user.modals.disable.title")
            : t("user.modals.disable.enableTitle"),
        },
      ),
    [show, t],
  );

  const openForceLogout = useCallback(
    (target: StaffTarget, onSuccess: () => void) =>
      show(<ForceLogoutPage {...target} onSuccess={onSuccess} />, {
        key: `staff-force-logout-${target.userId}`,
        title: t("user.modals.forceLogout.title"),
      }),
    [show, t],
  );

  const openWarn = useCallback(
    (target: StaffTarget, onSuccess: () => void) =>
      show(<WarnPage {...target} onSuccess={onSuccess} />, {
        key: `staff-warn-${target.userId}`,
        title: t("user.modals.warn.title"),
      }),
    [show, t],
  );

  const openRestrict = useCallback(
    (target: StaffTarget, onSuccess: (user: APIPrivateUser) => void) =>
      show(<RestrictPage {...target} onSuccess={onSuccess} />, {
        key: `staff-restrict-${target.userId}`,
        title: t("user.modals.restrict.title"),
      }),
    [show, t],
  );

  const openDelete = useCallback(
    (
      target: StaffTarget,
      options: {
        isFounder: boolean;
        allowHardDeleteOnly?: boolean;
        onSoftDeleted: (user: APIPrivateUser) => void;
        onHardDeleted: () => void;
      },
    ) =>
      show(
        <DeletePage
          {...target}
          isFounder={options.isFounder}
          allowHardDeleteOnly={options.allowHardDeleteOnly ?? false}
          onSoftDeleted={options.onSoftDeleted}
          onHardDeleted={options.onHardDeleted}
        />,
        {
          key: `staff-delete-${target.userId}`,
          title: options.allowHardDeleteOnly
            ? t("user.modals.delete.hardTitle")
            : t("user.modals.delete.softTitle"),
        },
      ),
    [show, t],
  );

  const openSetPassword = useCallback(
    (target: StaffTarget) =>
      show(<SetPasswordPage {...target} />, {
        key: `staff-set-password-${target.userId}`,
        title: t("user.modals.setPassword.title"),
      }),
    [show, t],
  );

  return {
    openDisable,
    openForceLogout,
    openWarn,
    openRestrict,
    openDelete,
    openSetPassword,
  };
}
