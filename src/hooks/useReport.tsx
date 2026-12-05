import { ReportPage, type ReportTarget } from "@components/Report/ReportPage";
import { useSheetPage } from "@hooks/useSheet";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function useReport() {
  const { push } = useSheetPage();
  const { t } = useTranslation("common");

  const open = useCallback(
    (target: ReportTarget) => {
      push(<ReportPage {...target} />, {
        key: `report-${target.targetType}-${target.targetId}`,
        title: t("report.title", { label: target.contentLabel }),
      });
    },
    [push, t],
  );

  return { open };
}
