import { Button } from "@components/Button";
import { ApplicationPage } from "@components/Developers/ApplicationPage";
import { CopyCard } from "@components/Developers/CopyCard";
import {
  ApplicationIcon,
  APPLICATIONS_QUERY_KEY,
} from "@components/UserSettings/ApplicationIcon";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { SettingsDraft } from "@contexts/SettingsDrafts.context";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication } from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Href, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const ICON_SIZE = 512;

function extensionForMime(mime: string) {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

const ApplicationEditor = observer(
  ({ application }: { application: APIApplication }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const router = useRouter();
    const queryClient = useQueryClient();

    const [name, setName] = useState(application.name);
    const [description, setDescription] = useState(
      application.description ?? "",
    );

    const replaceInCache = (updated: APIApplication) =>
      queryClient.setQueryData<APIApplication[]>(
        APPLICATIONS_QUERY_KEY,
        (previous) =>
          previous?.map((entry) => (entry.id === updated.id ? updated : entry)),
      );

    const showError = (error: unknown) =>
      app.toasts.error(formatRestError(error, t("applications.error")));

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: () =>
        app.rest.patch<APIApplication>(`/applications/${application.id}`, {
          name,
          description: description.trim() || null,
        }),
      onSuccess: (updated) => {
        replaceInCache(updated);
        setName(updated.name);
        setDescription(updated.description ?? "");
        app.toasts.success(t("applications.saved"));
      },
      onError: showError,
    });

    const { mutate: uploadIcon, isPending: uploading } = useMutation({
      mutationFn: ({ path, mime }: { path: string; mime: string }) => {
        const formData = new FormData();
        formData.append("icon", {
          uri: path,
          type: mime,
          name: `application-icon.${extensionForMime(mime)}`,
        } as unknown as Blob);
        return app.rest.putFormData<APIApplication>(
          `/applications/${application.id}/icon`,
          formData,
        );
      },
      onSuccess: replaceInCache,
      onError: showError,
    });

    const { mutate: removeIcon, isPending: removingIcon } = useMutation({
      mutationFn: () =>
        app.rest.delete<APIApplication>(`/applications/${application.id}/icon`),
      onSuccess: replaceInCache,
      onError: showError,
    });

    const pickIcon = () => {
      ImagePicker.openPicker({
        mediaType: "photo",
        cropping: true,
        width: ICON_SIZE,
        height: ICON_SIZE,
      })
        .then((image) =>
          uploadIcon({ path: image.path, mime: image.mime ?? "image/jpeg" }),
        )
        .catch(() => {
          return;
        });
    };

    const handleDelete = async () => {
      const confirmed = await app.dialogs.confirm({
        title: t("applications.delete"),
        description: t("applications.deleteConfirm", {
          name: application.name,
        }),
        confirmLabel: t("applications.delete"),
        cancelLabel: t("common:cancel"),
        danger: true,
      });
      if (!confirmed) return;

      try {
        await app.rest.delete(`/applications/${application.id}`);
      } catch (error) {
        showError(error);
        return;
      }
      queryClient.setQueryData<APIApplication[]>(
        APPLICATIONS_QUERY_KEY,
        (previous) => previous?.filter((entry) => entry.id !== application.id),
      );
      app.toasts.success(t("applications.deleted"));
      router.dismissTo("/settings/applications" as Href);
    };

    const dirty =
      name !== application.name ||
      description.trim() !== (application.description ?? "");
    const busy = saving || uploading || removingIcon;

    return (
      <>
        <SettingsCard gap={12}>
          <View style={styles.identity}>
            <ApplicationIcon application={application} />
            <View style={styles.identityText}>
              <Typography level="body-md" weight="bold">
                {application.name}
              </Typography>
            </View>
          </View>

          <Box style={styles.iconActions}>
            <Box style={styles.buttonRow}>
              <Button
                size="sm"
                variant="outlined"
                disabled={busy}
                loading={uploading}
                onPress={pickIcon}
              >
                {t("applications.uploadIcon")}
              </Button>
              {application.icon ? (
                <Button
                  size="sm"
                  variant="plain"
                  color="neutral"
                  disabled={busy}
                  onPress={() => removeIcon()}
                >
                  {t("applications.removeIcon")}
                </Button>
              ) : null}
            </Box>
            <Typography level="body-xs" textColor="muted">
              {t("applications.iconHint")}
            </Typography>
          </Box>

          <Box style={styles.field}>
            <Typography weight={500}>{t("applications.name")}</Typography>
            <InputDefault
              fullWidth
              value={name}
              maxLength={32}
              onChangeText={setName}
              accessibilityLabel={t("applications.name")}
            />
          </Box>

          <Box style={styles.field}>
            <Typography weight={500}>
              {t("applications.description")}
            </Typography>
            <InputDefault
              fullWidth
              multiline
              value={description}
              maxLength={400}
              placeholder={t("applications.descriptionPlaceholder")}
              onChangeText={setDescription}
              accessibilityLabel={t("applications.description")}
            />
          </Box>
        </SettingsCard>

        <CopyCard
          title={t("applications.applicationId")}
          description={t("applications.applicationIdDescription")}
          value={application.id}
          copyLabel={t("applications.copyId")}
        />

        <Button
          size="sm"
          variant="outlined"
          color="danger"
          disabled={busy}
          onPress={() => void handleDelete()}
          style={styles.deleteButton}
        >
          {t("applications.delete")}
        </Button>

        <SettingsDraft
          dirty={dirty}
          saving={saving}
          canSave={!busy && name.trim().length >= 2}
          onSave={() => save()}
          onReset={() => {
            setName(application.name);
            setDescription(application.description ?? "");
          }}
        />
      </>
    );
  },
);

export default function ApplicationGeneralScreen() {
  const { t } = useTranslation("settings");

  return (
    <ApplicationPage title={t("developers.general")}>
      {(application) => <ApplicationEditor application={application} />}
    </ApplicationPage>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  identityText: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  iconActions: {
    gap: 6,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 4,
  },
  field: {
    gap: 2,
  },
  deleteButton: {
    alignSelf: "flex-start",
  },
});
