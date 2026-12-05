import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type {
  APISpaceMemberProfileVersion,
  APIUserProfileVersion,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { CircularProgress, Typography, useTheme } from "@mutualzz/ui-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getErrorMessage } from "@utils/errors";
import {
  formatAbsoluteTimestamp,
  formatRelativeTimestamp,
} from "@utils/formatTimestamp";
import { observer } from "mobx-react-lite";
import {
  ClockCounterClockwiseIcon,
  TrashIcon,
  XIcon,
} from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

export type ProfileVersionEntry =
  | APIUserProfileVersion
  | APISpaceMemberProfileVersion;

interface Props {
  spaceId?: string | null;
  onRestore: (version: ProfileVersionEntry) => void;
}

export const ProfileVersionHistoryPage = observer(
  ({ spaceId = null, onRestore }: Props) => {
    const { t, i18n } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const page = useSheetPage();
    const queryClient = useQueryClient();
    const { theme } = useTheme();
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
    const accountId = app.account?.id;
    const versionsQueryKey = ["profile-versions", accountId, spaceId ?? "main"];
    const mutedColor = String(theme.typography.colors.muted);

    const {
      data: versions,
      isLoading,
      isError,
    } = useQuery({
      queryKey: versionsQueryKey,
      enabled: !!accountId,
      queryFn: (): Promise<ProfileVersionEntry[]> =>
        spaceId
          ? app.profiles.getSpaceVersions(spaceId)
          : app.profiles.getVersions(),
    });

    const { mutate: deleteVersion, isPending: deleting } = useMutation({
      mutationFn: (versionId: string) =>
        spaceId
          ? app.profiles.deleteSpaceVersion(spaceId, versionId)
          : app.profiles.deleteVersion(versionId),
      onSuccess: (_result, versionId) => {
        queryClient.setQueryData<ProfileVersionEntry[]>(
          versionsQueryKey,
          (current) =>
            current?.filter((version) => version.id !== versionId) ?? current,
        );
        setPendingDeleteId(null);
      },
      onError: (error) =>
        app.toasts.error(
          getErrorMessage(error, t("profile.history.deleteFailed")),
        ),
    });

    const restore = (version: ProfileVersionEntry) => {
      onRestore(version);
      app.toasts.success(t("profile.history.restored"));
      void page.pop();
    };

    return (
      <SheetPage>
        <View style={styles.body}>
          {isLoading ? (
            <View style={styles.center}>
              <CircularProgress size={24} />
            </View>
          ) : isError ? (
            <Typography level="body-sm" textColor="muted">
              {t("profile.history.failed")}
            </Typography>
          ) : !versions || versions.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("profile.history.empty")}
            </Typography>
          ) : (
            versions.map((version) => {
              const savedAtSeconds = new Date(version.savedAt).getTime() / 1000;
              const blocks = version.profile.blocks;

              return (
                <View
                  key={version.id}
                  style={[
                    styles.row,
                    {
                      backgroundColor: formatColor(theme.colors.neutral, {
                        alpha: 8,
                        format: "hexa",
                      }),
                    },
                  ]}
                >
                  <ClockCounterClockwiseIcon size={16} color={mutedColor} />
                  <View style={styles.text}>
                    <Typography level="body-sm" weight={600}>
                      {formatRelativeTimestamp(
                        savedAtSeconds,
                        Date.now(),
                        i18n.language,
                      )}
                    </Typography>
                    <Typography level="body-xs" textColor="muted">
                      {formatAbsoluteTimestamp(
                        savedAtSeconds,
                        "f",
                        i18n.language,
                      )}{" "}
                      ·{" "}
                      {blocks
                        ? t("profile.history.blockCount", {
                            count: blocks.length,
                          })
                        : t("profile.history.usesMainLayout")}
                    </Typography>
                  </View>
                  {pendingDeleteId === version.id ? (
                    <>
                      <Button
                        size="sm"
                        color="danger"
                        disabled={deleting}
                        onPress={() => deleteVersion(version.id)}
                      >
                        {t("profile.history.confirmDelete")}
                      </Button>
                      <IconButton
                        padding={6}
                        accessibilityLabel={tCommon("cancel")}
                        onPress={() => setPendingDeleteId(null)}
                      >
                        <XIcon size={16} color={mutedColor} />
                      </IconButton>
                    </>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        color="neutral"
                        onPress={() => restore(version)}
                      >
                        {t("profile.history.restore")}
                      </Button>
                      <IconButton
                        padding={6}
                        color="danger"
                        accessibilityLabel={t("profile.history.delete")}
                        onPress={() => setPendingDeleteId(version.id)}
                      >
                        <TrashIcon
                          size={16}
                          color={String(theme.colors.danger)}
                        />
                      </IconButton>
                    </>
                  )}
                </View>
              );
            })
          )}
        </View>
      </SheetPage>
    );
  },
);

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 6,
  },
  center: {
    alignItems: "center",
    paddingVertical: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
});
