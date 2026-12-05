import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetField } from "@components/Sheet/SheetField";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffSpace } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

export type StaffSpaceActionMode = "lockdown" | "lift" | "delete";

const REASON_MAX_LENGTH = 512;
const VANITY_REASON_MAX_LENGTH = 400;
const VANITY_MAX_LENGTH = 32;

const modeKeys = {
  lockdown: {
    title: "report.actions.lockDownSpace",
    body: "space.modals.lockdownBody",
    success: "report.toasts.lockdownSuccess",
    danger: true,
  },
  lift: {
    title: "space.actions.liftLockdown",
    body: "space.modals.liftBody",
    success: "space.toasts.lockdownLifted",
    danger: false,
  },
  delete: {
    title: "report.actions.shutDownSpace",
    body: "space.modals.deleteBody",
    success: "space.toasts.deleted",
    danger: true,
  },
} as const;

interface ActionPageProps {
  space: APIStaffSpace;
  mode: StaffSpaceActionMode;
  onUpdated: (space: APIStaffSpace) => void;
  onDeleted: () => void;
}

const ReasonField = ({
  value,
  maxLength,
  onChange,
}: {
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
}) => {
  const { t } = useTranslation("staff");
  return (
    <SheetField
      label={t("user.modals.reasonRequired")}
      placeholder={t("space.modals.reasonPlaceholder")}
      value={value}
      maxLength={maxLength}
      onChangeText={onChange}
      autoCapitalize="sentences"
      multiline
    />
  );
};

const StaffSpaceActionPage = observer(
  ({ space, mode, onUpdated, onDeleted }: ActionPageProps) => {
    const { t } = useTranslation("staff");
    const app = useAppStore();
    const page = useSheetPage();
    const [reason, setReason] = useState("");
    const [confirmName, setConfirmName] = useState("");
    const [error, setError] = useState<string | null>(null);
    const keys = modeKeys[mode];

    const { mutate: submit, isPending } = useMutation({
      mutationKey: ["staff-space-action", mode, space.id],
      mutationFn: async () => {
        if (mode === "delete") {
          const ack = await app.gateway.deleteStaffSpace(
            space.id,
            reason.trim(),
          );
          if (!ack.ok) throw new Error(ack.message);
          return null;
        }
        const ack = await app.gateway.setStaffSpaceLockdown(
          space.id,
          mode === "lockdown",
          reason.trim(),
        );
        if (!ack.ok) throw new Error(ack.message);
        return ack.space;
      },
      onSuccess: async (updated) => {
        app.toasts.success(t(keys.success));
        await page.close();
        if (updated) onUpdated(updated);
        else onDeleted();
      },
      onError: (exception) =>
        setError(exception.message || t("spaces.updateError")),
    });

    const nameConfirmed =
      mode !== "delete" || confirmName.trim() === space.name.trim();

    return (
      <SheetConfirmPage
        description={t(keys.body, { name: space.name })}
        confirmLabel={t(keys.title)}
        danger={keys.danger}
        pending={isPending}
        confirmDisabled={!reason.trim() || !nameConfirmed}
        error={error}
        onConfirm={() => submit()}
        onCancel={() => void page.close()}
      >
        <ReasonField
          value={reason}
          maxLength={REASON_MAX_LENGTH}
          onChange={setReason}
        />
        {mode === "delete" ? (
          <SheetField
            label={t("space.modals.confirmName", { name: space.name })}
            value={confirmName}
            onChangeText={setConfirmName}
            autoCapitalize="none"
            autoCorrect={false}
          />
        ) : null}
      </SheetConfirmPage>
    );
  },
);

const StaffSpaceVanityPage = observer(
  ({
    space,
    onUpdated,
  }: {
    space: APIStaffSpace;
    onUpdated: (space: APIStaffSpace) => void;
  }) => {
    const { t } = useTranslation("staff");
    const { t: tSpace } = useTranslation("space");
    const app = useAppStore();
    const page = useSheetPage();
    const [code, setCode] = useState(space.vanityCode ?? "");
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);

    const normalizedCode = code.trim().toLowerCase();
    const changed = normalizedCode !== (space.vanityCode ?? "");
    const removing = changed && normalizedCode === "";

    const { mutate: save, isPending } = useMutation({
      mutationKey: ["staff-set-space-vanity", space.id],
      mutationFn: async () => {
        const ack = await app.gateway.setStaffSpaceVanity(
          space.id,
          normalizedCode || null,
          reason.trim(),
        );
        if (!ack.ok) throw new Error(ack.message);
        return ack.space;
      },
      onSuccess: async (updated) => {
        app.toasts.success(tSpace("vanity.updated"));
        await page.close();
        onUpdated(updated);
      },
      onError: (exception) =>
        setError(exception.message || t("spaces.updateError")),
    });

    return (
      <SheetConfirmPage
        description={t("space.modals.vanityBody", { name: space.name })}
        confirmLabel={
          removing ? tSpace("vanity.remove") : tSpace("vanity.save")
        }
        danger={removing}
        pending={isPending}
        confirmDisabled={!changed || !reason.trim()}
        error={error}
        onConfirm={() => save()}
        onCancel={() => void page.close()}
      >
        <SheetField
          label={tSpace("vanity.title")}
          value={code}
          maxLength={VANITY_MAX_LENGTH}
          autoCapitalize="none"
          autoCorrect={false}
          startDecorator={
            <Typography level="body-sm" textColor="muted">
              /invite/
            </Typography>
          }
          onChangeText={(value) => {
            setError(null);
            setCode(value);
          }}
        />
        <ReasonField
          value={reason}
          maxLength={VANITY_REASON_MAX_LENGTH}
          onChange={setReason}
        />
      </SheetConfirmPage>
    );
  },
);

export function useStaffSpaceSheets() {
  const { show } = useSheet();
  const { t } = useTranslation("staff");

  const openAction = useCallback(
    (
      space: APIStaffSpace,
      mode: StaffSpaceActionMode,
      handlers: {
        onUpdated: (space: APIStaffSpace) => void;
        onDeleted: () => void;
      },
    ) =>
      show(<StaffSpaceActionPage space={space} mode={mode} {...handlers} />, {
        key: `staff-space-${mode}-${space.id}`,
        title: t(modeKeys[mode].title),
      }),
    [show, t],
  );

  const openVanity = useCallback(
    (space: APIStaffSpace, onUpdated: (space: APIStaffSpace) => void) =>
      show(<StaffSpaceVanityPage space={space} onUpdated={onUpdated} />, {
        key: `staff-space-vanity-${space.id}`,
        title: t("space.actions.changeVanity"),
      }),
    [show, t],
  );

  return { openAction, openVanity };
}
