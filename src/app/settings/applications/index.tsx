import { Button } from "@components/Button";
import { ApplicationCreatePage } from "@components/Developers/ApplicationCreatePage";
import { useApplications } from "@components/Developers/useApplications";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { ListSkeleton } from "@components/Skeletons";
import { ApplicationIcon } from "@components/UserSettings/ApplicationIcon";
import {
  SettingsScroll,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { SettingsIconTile } from "@components/UserSettings/SettingsIconTile";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { Snowflake } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { MAX_APPLICATIONS_PER_USER } from "@mutualzz/validators";
import { openExternalLink } from "@utils/openExternalLink";
import type { Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { BookOpenIcon, CaretRightIcon, PlusIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const DOCS_URL = "https://docs.mutualzz.com";

const ApplicationsSettings = () => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const { show } = useSheet();
  const { navigate } = useAppNavigation();

  const { data: applications, error, isLoading } = useApplications();

  const openApplication = (applicationId: Snowflake) =>
    navigate(`/settings/applications/${applicationId}` as Href);

  const count = applications?.length ?? 0;

  const openCreate = () =>
    show(
      <ApplicationCreatePage onCreated={({ id }) => openApplication(id)} />,
      {
        key: "application-create",
        title: t("applications.create"),
      },
    );

  return (
    <SettingsScreen
      title={t("developers.title")}
      contentStyle={styles.content}
      headerRight={
        <Button
          size="sm"
          color="success"
          startDecorator={<PlusIcon weight="bold" />}
          disabled={!applications || count >= MAX_APPLICATIONS_PER_USER}
          onPress={openCreate}
        >
          {t("applications.create")}
        </Button>
      }
    >
      <SettingsScroll>
        <Box gap={1}>
          <Typography level="body-sm" textColor="muted">
            {t("developers.intro")}
          </Typography>
          {applications ? (
            <Typography level="body-xs" textColor="muted">
              {t("applications.limit", {
                count,
                max: MAX_APPLICATIONS_PER_USER,
              })}
            </Typography>
          ) : null}
        </Box>

        {isLoading ? (
          <ListSkeleton label={tChat("loading")} count={2} leading="icon" />
        ) : !applications || count === 0 ? (
          <Typography textColor="muted" style={styles.empty}>
            {error
              ? formatRestError(error, t("applications.error"))
              : t("applications.empty")}
          </Typography>
        ) : (
          <SettingsSection>
            {applications.map((application) => (
              <Pressable
                key={application.id}
                accessibilityRole="button"
                accessibilityLabel={application.name}
                onPress={() => openApplication(application.id)}
                style={styles.row}
              >
                <ApplicationIcon application={application} size={40} />
                <View style={styles.rowText}>
                  <Typography level="body-md" weight="bold" truncate="single">
                    {application.name}
                  </Typography>
                  <Typography
                    level="body-sm"
                    textColor="muted"
                    truncate="single"
                    style={styles.monospace}
                  >
                    {application.id}
                  </Typography>
                </View>
                <CaretRightIcon
                  size={16}
                  color={theme.typography.colors.muted}
                />
              </Pressable>
            ))}
          </SettingsSection>
        )}

        <SheetSection>
          <SheetRow
            label={t("developers.documentation")}
            start={<SettingsIconTile Icon={BookOpenIcon} />}
            caret
            onPress={() => void openExternalLink(app, DOCS_URL)}
          />
        </SheetSection>
      </SettingsScroll>
    </SettingsScreen>
  );
};

export default observer(ApplicationsSettings);

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  empty: {
    textAlign: "center",
    paddingVertical: 32,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  monospace: {
    fontFamily: "monospace",
  },
});
