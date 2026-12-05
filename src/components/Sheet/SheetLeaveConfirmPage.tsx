import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import type { SheetPageOptions } from "@components/Sheet/Sheet.types";
import { useSheetPage } from "@hooks/useSheet";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export const SHEET_LEAVE_CONFIRM_OPTIONS: SheetPageOptions = {
  key: "leave-unsaved",
};

export function SheetLeaveConfirmPage({ onLeave }: { onLeave: () => void }) {
  const { t } = useTranslation("settings");
  const page = useSheetPage();
  const { setTitle } = page;

  useEffect(() => {
    setTitle(t("profile.editor.leaveTitle"));
  }, [setTitle, t]);

  return (
    <SheetConfirmPage
      description={t("profile.editor.leaveDescription")}
      confirmLabel={t("profile.editor.leaveConfirm")}
      onConfirm={onLeave}
      onCancel={page.pop}
    />
  );
}
