import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { reportReasonKeys } from "@mutualzz/i18n";
import type {
  HttpException,
  ReportReason,
  ReportTargetType,
} from "@mutualzz/types";
import { InputDefault } from "@mutualzz/ui-native";
import { reportReasons } from "@mutualzz/validators";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export interface ReportTarget {
  targetType: ReportTargetType;
  targetId: string;
  contentLabel: string;
}

export const ReportPage = observer(({ targetType, targetId }: ReportTarget) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("common");
  const [reason, setReason] = useState<ReportReason>("spam");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { mutate: submitReport, isPending } = useMutation({
    mutationKey: ["create-report", targetType, targetId],
    mutationFn: () =>
      app.rest.post("/reports", {
        targetType,
        targetId,
        reason,
        description: description.trim() || undefined,
      }),
    onMutate: () => setError(null),
    onSuccess: async () => {
      await page.close();
      app.toasts.success(t("report.success"));
    },
    onError: (requestError: HttpException) => setError(requestError.message),
  });

  return (
    <SheetConfirmPage
      description={t("report.description")}
      confirmLabel={t("report.submit")}
      pendingLabel={t("report.submitting")}
      pending={isPending}
      error={error}
      onConfirm={() => submitReport()}
    >
      <SheetSection>
        {reportReasons.map((reportReason) => (
          <SheetRow
            key={reportReason}
            label={t(reportReasonKeys[reportReason])}
            selectionRole="radio"
            checked={reason === reportReason}
            disabled={isPending}
            onPress={() => setReason(reportReason)}
          />
        ))}
      </SheetSection>
      <InputDefault
        fullWidth
        multiline
        placeholder={t("report.detailsPlaceholder")}
        accessibilityLabel={t("report.detailsPlaceholder")}
        value={description}
        editable={!isPending}
        onChangeText={setDescription}
      />
    </SheetConfirmPage>
  );
});
