import { ApplicationInstallation } from "@components/Developers/ApplicationInstallation";
import { ApplicationPage } from "@components/Developers/ApplicationPage";
import { useTranslation } from "react-i18next";

export default function ApplicationInstallationScreen() {
  const { t } = useTranslation("settings");

  return (
    <ApplicationPage title={t("developers.installation")}>
      {(application) => <ApplicationInstallation application={application} />}
    </ApplicationPage>
  );
}
