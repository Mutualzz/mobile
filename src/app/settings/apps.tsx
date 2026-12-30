import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  SettingsScroll,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppStore } from "@hooks/useStores";
import { USER_APPS_QUERY_KEY, useUserApps } from "@hooks/useUserApps";
import { formatRestError } from "@mutualzz/client";
import type { APIUserApp, Snowflake } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const AuthorizedAppsSettings = () => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { data: userApps, error, isLoading } = useUserApps();

  const {
    mutate: removeApp,
    isPending: removing,
    variables: removingId,
  } = useMutation({
    mutationFn: (applicationId: Snowflake) =>
      app.rest.delete(`/@me/apps/${applicationId}`),
    onSuccess: (_removed, applicationId) =>
      queryClient.setQueryData<APIUserApp[]>(USER_APPS_QUERY_KEY, (previous) =>
        previous?.filter(({ application }) => application.id !== applicationId),
      ),
    onError: (removeError) =>
      app.toasts.error(formatRestError(removeError, t("applications.error"))),
  });

  return (
    <SettingsScreen title={t("pages.authorizedApps")}>
      <SettingsScroll>
        {isLoading ? (
          <ListSkeleton label={tChat("loading")} count={2} leading="avatar" />
        ) : (
          <SettingsSection description={t("apps.hint")}>
            {!userApps?.length ? (
              <Typography level="body-sm" textColor="muted">
                {error
                  ? formatRestError(error, t("applications.error"))
                  : t("apps.empty")}
              </Typography>
            ) : (
              userApps.map(({ application, bot }) => (
                <Box
                  key={application.id}
                  flexDirection="row"
                  alignItems="center"
                  gap={3}
                >
                  <UserAvatar user={bot} size={40} />
                  <Box flex={1} minWidth={0}>
                    <Typography level="body-md" weight="bold" truncate="single">
                      {bot.globalName ?? application.name}
                    </Typography>
                  </Box>
                  <Button
                    size="sm"
                    variant="outlined"
                    color="danger"
                    disabled={removing}
                    loading={removing && removingId === application.id}
                    onPress={() => removeApp(application.id)}
                  >
                    {tCommon("remove")}
                  </Button>
                </Box>
              ))
            )}
          </SettingsSection>
        )}
      </SettingsScroll>
    </SettingsScreen>
  );
};

export default observer(AuthorizedAppsSettings);
