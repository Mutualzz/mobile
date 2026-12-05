import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import {
  ApplicationIcon,
  APPLICATIONS_QUERY_KEY,
} from "@components/UserSettings/ApplicationIcon";
import {
  SettingsScroll,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication } from "@mutualzz/types";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { MAX_APPLICATIONS_PER_USER } from "@mutualzz/validators";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { CaretRightIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const ApplicationsSettings = () => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const { navigate } = useAppNavigation();
  const [newName, setNewName] = useState("");

  const { data: applications = [], isLoading } = useQuery({
    queryKey: APPLICATIONS_QUERY_KEY,
    queryFn: () => app.rest.get<APIApplication[]>("/applications/@me"),
  });

  const { mutate: create, isPending: creating } = useMutation({
    mutationFn: () =>
      app.rest.post<APIApplication>("/applications", { name: newName }),
    onSuccess: (created) => {
      queryClient.setQueryData<APIApplication[]>(
        APPLICATIONS_QUERY_KEY,
        (previous) => [created, ...(previous ?? [])],
      );
      setNewName("");
      app.toasts.success(t("applications.created"));
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("applications.error"))),
  });

  const atLimit = applications.length >= MAX_APPLICATIONS_PER_USER;
  const canCreate = !atLimit && !creating && newName.trim().length >= 2;

  return (
    <SettingsScreen
      title={t("pages.applications")}
      contentStyle={styles.content}
    >
      <SettingsScroll>
        <SettingsSection description={t("applications.intro")}>
          <Box style={styles.createField}>
            <Typography level="body-md" weight="bold">
              {t("applications.create")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {t("applications.createDescription")}
            </Typography>
            <View style={styles.createRow}>
              <View style={styles.createInput}>
                <InputDefault
                  fullWidth
                  value={newName}
                  maxLength={32}
                  editable={!atLimit}
                  onChangeText={setNewName}
                  accessibilityLabel={t("applications.create")}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (canCreate) create();
                  }}
                />
              </View>
              <Button
                color="success"
                disabled={!canCreate}
                loading={creating}
                onPress={() => create()}
              >
                {t("applications.create")}
              </Button>
            </View>
            <Typography level="body-xs" textColor="muted">
              {t("applications.limit", {
                count: applications.length,
                max: MAX_APPLICATIONS_PER_USER,
              })}
            </Typography>
            <Typography level="body-xs" textColor="muted">
              {t("applications.applicationIdDescription")}
            </Typography>
          </Box>
        </SettingsSection>

        {isLoading ? (
          <ListSkeleton label={tChat("loading")} count={2} leading="icon" />
        ) : applications.length === 0 ? (
          <Typography textColor="muted" style={styles.empty}>
            {t("applications.empty")}
          </Typography>
        ) : (
          <SettingsSection>
            {applications.map((application) => (
              <Pressable
                key={application.id}
                accessibilityRole="button"
                accessibilityLabel={application.name}
                onPress={() =>
                  navigate(`/settings/applications/${application.id}` as Href)
                }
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
      </SettingsScroll>
    </SettingsScreen>
  );
};

export default observer(ApplicationsSettings);

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  createField: {
    gap: 6,
  },
  createRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  createInput: {
    flex: 1,
    minWidth: 0,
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
