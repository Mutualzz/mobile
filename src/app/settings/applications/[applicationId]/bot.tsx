import { ApplicationBot } from "@components/Developers/ApplicationBot";
import { ApplicationPage } from "@components/Developers/ApplicationPage";
import { useTranslation } from "react-i18next";

export default function ApplicationBotScreen() {
  const { t } = useTranslation("settings");

  return (
    <ApplicationPage title={t("bot.title")}>
      {(application) => <ApplicationBot application={application} />}
    </ApplicationPage>
  );
}
