import { Button } from "@components/Button";
import { InstallationEditor } from "@components/Developers/InstallationEditor";
import { useApplicationBot } from "@components/Developers/useApplicationBot";
import { ListSkeleton } from "@components/Skeletons";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Href } from "expo-router";
import { useTranslation } from "react-i18next";

interface Props {
  application: APIApplication;
}

export const ApplicationInstallation = ({ application }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const { navigate } = useAppNavigation();
  const { bot, error, isLoading, setBot } = useApplicationBot(application.id);

  if (isLoading)
    return <ListSkeleton label={tChat("loading")} count={2} leading="icon" />;

  if (bot) return <InstallationEditor bot={bot} onBotChange={setBot} />;

  if (error)
    return (
      <Box py={6}>
        <Typography textColor="muted" style={{ textAlign: "center" }}>
          {formatRestError(error, t("applications.error"))}
        </Typography>
      </Box>
    );

  return (
    <SettingsCard title={t("bot.link")} description={t("developers.noBot")}>
      <Button
        size="sm"
        variant="outlined"
        onPress={() =>
          navigate(`/settings/applications/${application.id}/bot` as Href, {
            replace: true,
          })
        }
        style={{ alignSelf: "flex-start" }}
      >
        {t("developers.goToBot")}
      </Button>
    </SettingsCard>
  );
};
