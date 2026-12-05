import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export const NoiseSuppressionPage = observer(() => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const voice = app.voice;
  const pending = voice.noiseSuppressionPending;

  return (
    <SheetPage>
      <SheetSection>
        <SheetRow
          label={t("voice.controls.noiseSuppression")}
          description={
            pending
              ? t("voice.controls.noiseSuppressionApplying")
              : t("voice.controls.noiseSuppressionDescription")
          }
          switchValue={voice.noiseSuppression}
          disabled={pending}
          onPress={() =>
            void voice.setNoiseSuppression(!voice.noiseSuppression)
          }
        />
      </SheetSection>
    </SheetPage>
  );
});

export function useNoiseSuppressionPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(() => {
    push(<NoiseSuppressionPage />, {
      key: "noise-suppression",
      title: t("voice.controls.noiseSuppression"),
    });
  }, [push, t]);
}
