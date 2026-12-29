import { useApplications } from "@components/Developers/useApplications";
import { ListSkeleton } from "@components/Skeletons";
import { SettingsScroll } from "@components/UserSettings/SettingsField";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useLocalSearchParams } from "expo-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  title?: string;
  children: (application: APIApplication) => ReactNode;
}

export const ApplicationPage = ({ title, children }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const { applicationId } = useLocalSearchParams<{ applicationId: string }>();
  const { data: applications, error, isLoading } = useApplications();
  const application = applications?.find(({ id }) => id === applicationId);

  return (
    <SettingsScreen
      title={application?.name ?? t("pages.applications")}
      section={application ? title : undefined}
    >
      <SettingsScroll key={application?.id}>
        {isLoading ? (
          <ListSkeleton label={tChat("loading")} count={2} leading="icon" />
        ) : application ? (
          children(application)
        ) : (
          <Box py={6}>
            <Typography textColor="muted" style={{ textAlign: "center" }}>
              {error
                ? formatRestError(error, t("applications.error"))
                : t("developers.notFound")}
            </Typography>
          </Box>
        )}
      </SettingsScroll>
    </SettingsScreen>
  );
};
