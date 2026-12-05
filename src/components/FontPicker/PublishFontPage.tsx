import {
  DECLARABLE_FONT_LICENSES,
  LICENSE_LABEL_KEYS,
  useFontActions,
  type DeclarableFontLicense,
} from "@components/FontPicker/useFonts";
import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIFont } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  font: APIFont;
}

export const PublishFontPage = observer(({ font }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("settings");
  const { publish } = useFontActions();

  const detected = font.licenseKind !== "unknown" && !font.licenseDeclared;
  const [licenseKind, setLicenseKind] = useState<DeclarableFontLicense | null>(
    font.licenseDeclared && font.licenseKind !== "unknown"
      ? font.licenseKind
      : null,
  );
  const [confirmRights, setConfirmRights] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canPublish = detected || (!!licenseKind && confirmRights);

  const submit = async () => {
    setPending(true);
    setError(null);
    try {
      await publish(
        font.id,
        detected || !licenseKind
          ? undefined
          : { licenseKind, confirmRights: true },
      );
      app.toasts.success(t("fonts.publish.success"));
      await page.pop();
    } catch (publishError) {
      setError(formatRestError(publishError, t("fonts.publish.failed")));
      setPending(false);
    }
  };

  return (
    <SheetConfirmPage
      description={t("fonts.publish.description")}
      confirmLabel={t("fonts.publish.action")}
      danger={false}
      pending={pending}
      confirmDisabled={!canPublish}
      error={error}
      onConfirm={() => void submit()}
    >
      {detected ? (
        <Typography level="body-sm">
          {t("fonts.publish.detected", {
            license: t(LICENSE_LABEL_KEYS[font.licenseKind]),
          })}
        </Typography>
      ) : (
        <>
          <Typography level="body-sm">
            {t("fonts.publish.notDetected")}
          </Typography>
          <SheetSection label={t("fonts.publish.licensePlaceholder")}>
            {DECLARABLE_FONT_LICENSES.map((license) => (
              <SheetRow
                key={license}
                label={t(LICENSE_LABEL_KEYS[license])}
                selectionRole="radio"
                checked={licenseKind === license}
                disabled={pending}
                onPress={() => setLicenseKind(license)}
              />
            ))}
          </SheetSection>
          <SheetSection>
            <SheetRow
              label={t("fonts.publish.confirmRights")}
              selectionRole="checkbox"
              checked={confirmRights}
              disabled={pending}
              onPress={() => setConfirmRights(!confirmRights)}
            />
          </SheetSection>
        </>
      )}
    </SheetConfirmPage>
  );
});
