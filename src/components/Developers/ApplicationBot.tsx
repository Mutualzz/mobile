import { Button } from "@components/Button";
import { BotEditor } from "@components/Developers/BotEditor";
import { CopyCard } from "@components/Developers/CopyCard";
import {
  useApplicationBot,
  useApplicationBotUser,
} from "@components/Developers/useApplicationBot";
import { ListSkeleton } from "@components/Skeletons";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type {
  APIApplication,
  APIApplicationBotWithToken,
} from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  application: APIApplication;
}

export const ApplicationBot = observer(({ application }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const [token, setToken] = useState<string | null>(null);
  const { bot, error: botError, setBot } = useApplicationBot(application.id);
  const {
    botUser,
    error: botUserError,
    setBotUser,
  } = useApplicationBotUser(application.id, !!bot);
  const botPath = `/applications/${application.id}/bot`;

  const { mutate: requestToken, isPending: requestingToken } = useMutation({
    mutationFn: () =>
      app.rest.post<APIApplicationBotWithToken>(
        bot ? `${botPath}/token` : botPath,
      ),
    onSuccess: ({ token: newToken, ...updatedBot }) => {
      setToken(newToken);
      setBot(updatedBot);
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("applications.error"))),
  });

  const confirmReset = async () => {
    const confirmed = await app.dialogs.confirm({
      title: t("bot.resetToken"),
      description: t("bot.resetConfirm"),
      confirmLabel: t("bot.resetToken"),
      cancelLabel: t("common:cancel"),
      danger: true,
    });
    if (confirmed) requestToken();
  };

  const loadError = botError ?? botUserError;

  if (loadError)
    return (
      <Box py={6}>
        <Typography textColor="muted" style={{ textAlign: "center" }}>
          {formatRestError(loadError, t("applications.error"))}
        </Typography>
      </Box>
    );

  if (bot === null)
    return (
      <SettingsCard title={t("bot.title")} description={t("bot.intro")}>
        <Button
          color="success"
          loading={requestingToken}
          disabled={requestingToken}
          onPress={() => requestToken()}
        >
          {t("bot.create")}
        </Button>
      </SettingsCard>
    );

  if (!bot || !botUser)
    return <ListSkeleton label={tChat("loading")} count={2} leading="icon" />;

  return (
    <BotEditor
      bot={bot}
      botUser={botUser}
      onBotChange={setBot}
      onBotUserChange={setBotUser}
    >
      <CopyCard
        title={t("bot.token")}
        description={token ? t("bot.tokenOnce") : t("bot.tokenHint")}
        value={token}
        copyLabel={t("bot.copyToken")}
      >
        <Button
          size="sm"
          variant="outlined"
          color="danger"
          loading={requestingToken}
          disabled={requestingToken}
          onPress={() => void confirmReset()}
        >
          {t("bot.resetToken")}
        </Button>
      </CopyCard>
    </BotEditor>
  );
});
