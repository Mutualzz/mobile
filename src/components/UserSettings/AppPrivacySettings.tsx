import { Button } from "@components/Button";
import {
  SettingsActionRow,
  SettingsSection,
  SettingsSelectRow,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { MusicPresenceSettings } from "@components/UserSettings/MusicPresenceSettings";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import { privacyLabelKey, type AccountSettingsPatch } from "@mutualzz/client";
import {
  DM_PRIVACY_OPTIONS,
  HttpStatusCode,
  PROFILE_VISIBILITY_OPTIONS,
  type DmPrivacy,
  type ProfileVisibility,
} from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Linking } from "react-native";
import { RestError } from "@stores/REST.store";

export const AppNsfwSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  const errorMessage = (error: unknown) =>
    error instanceof Error ? error.message : t("privacy.nsfwFailed");

  const startVerification = async () => {
    try {
      const result = await settings.startAgeVerification();
      if (result.status === "verified") {
        await settings.setNsfwEnabled(true);
        return;
      }
      if (result.url) await Linking.openURL(result.url);
    } catch (error) {
      app.toasts.error(errorMessage(error));
    }
  };

  const handleNsfwToggle = async (checked: boolean) => {
    try {
      await settings.setNsfwEnabled(checked);
    } catch (error) {
      if (
        checked &&
        error instanceof RestError &&
        error.status === HttpStatusCode.Forbidden
      ) {
        const confirmed = await app.dialogs.confirm({
          title: t("privacy.nsfwConfirmTitle"),
          description: t("privacy.nsfwConfirmBody"),
          confirmLabel: t("privacy.nsfwConfirmStart"),
        });
        if (confirmed) await startVerification();
        return;
      }
      app.toasts.error(errorMessage(error));
    }
  };

  return (
    <SettingsSection>
      <SettingsToggleRow
        title={t("privacy.nsfw")}
        description={t("privacy.nsfwDescription")}
        checked={settings.nsfwEnabled}
        onChange={(checked) => void handleNsfwToggle(checked)}
      />
      {settings.ageVerificationPending ? (
        <Box flexDirection="row" alignItems="center" gap={2} px={4} py={2}>
          <Typography level="body-sm" style={{ flex: 1 }}>
            {t("privacy.nsfwVerifying")}
          </Typography>
          <Button
            size="sm"
            color="neutral"
            loading={settings.ageVerificationChecking}
            onPress={() => void settings.checkAgeVerification()}
          >
            {t("privacy.nsfwCheckAgain")}
          </Button>
        </Box>
      ) : null}
    </SettingsSection>
  );
});

export const AppPrivacyGeneralSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;
  const openPrivacyPicker = useSettingsOptionSheet();

  if (!settings) return null;

  const patch = (next: Partial<AccountSettingsPatch>) => {
    settings.patchSettings(next);
  };

  const privacyLabel = (value: DmPrivacy | ProfileVisibility) =>
    t(privacyLabelKey(value));

  const privacyOptions = (values: readonly string[]) =>
    values.map((value) => ({
      value,
      label: privacyLabel(value as DmPrivacy | ProfileVisibility),
    }));

  return (
    <SettingsSection>
      <SettingsSelectRow
        title={t("privacy.whoCanDm")}
        description={t("privacy.whoCanDmDescription")}
        value={privacyLabel(settings.whoCanDm)}
        onPress={() =>
          openPrivacyPicker({
            key: "privacy-who-can-dm",
            title: t("privacy.whoCanDm"),
            caption: t("privacy.whoCanDmDescription"),
            options: privacyOptions(DM_PRIVACY_OPTIONS),
            selected: settings.whoCanDm,
            onSelect: (value) => patch({ whoCanDm: value as DmPrivacy }),
          })
        }
      />
      <SettingsSelectRow
        title={t("privacy.profileVisibility")}
        description={t("privacy.profileVisibilityDescription")}
        value={privacyLabel(settings.profileVisibility)}
        onPress={() =>
          openPrivacyPicker({
            key: "privacy-profile-visibility",
            title: t("privacy.profileVisibility"),
            caption: t("privacy.profileVisibilityDescription"),
            options: privacyOptions(PROFILE_VISIBILITY_OPTIONS),
            selected: settings.profileVisibility,
            onSelect: (value) =>
              patch({ profileVisibility: value as ProfileVisibility }),
          })
        }
      />
      <SettingsToggleRow
        title={t("privacy.shareSpaceInsights")}
        description={t("privacy.shareSpaceInsightsDescription")}
        checked={settings.shareSpaceInsights}
        onChange={(checked) => patch({ shareSpaceInsights: checked })}
      />
      <SettingsToggleRow
        title={t("textAndChat.sendTypingIndicators")}
        description={t("textAndChat.sendTypingIndicatorsDescription")}
        checked={settings.sendTypingIndicators}
        onChange={(checked) => patch({ sendTypingIndicators: checked })}
      />
      <SettingsToggleRow
        title={t("privacy.dontShowLinkWarning")}
        description={t("privacy.dontShowLinkWarningDescription")}
        checked={app.dontShowLinkWarning}
        onChange={(checked) => app.setDontShowLinkWarning(checked)}
      />
    </SettingsSection>
  );
});

export const AppActivitySettings = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const settings = app.settings;
  const queryClient = useQueryClient();

  if (!settings) return null;

  const clearHistory = async () => {
    try {
      await app.rest.delete("/@me/activity-history");
      await queryClient.invalidateQueries({
        queryKey: ["user-recent-activities"],
      });
      app.toasts.success(t("notifications.clearRecentActivityDone"));
    } catch {
      app.toasts.error(t("notifications.clearRecentActivityError"));
    }
  };

  const confirmClearHistory = async () => {
    const confirmed = await app.dialogs.confirm({
      title: t("notifications.clearRecentActivity"),
      description: t("notifications.clearRecentActivityDescription"),
      confirmLabel: t("notifications.clearRecentActivityAction"),
      cancelLabel: tCommon("cancel"),
      danger: true,
    });
    if (confirmed) void clearHistory();
  };

  return (
    <>
      <SettingsSection>
        <SettingsToggleRow
          title={t("notifications.shareActivity")}
          description={t("notifications.shareActivityDescription")}
          checked={settings.shareActivity}
          onChange={(checked) => {
            settings.setShareActivity(checked);
            void settings.sync();
          }}
        />
        <SettingsToggleRow
          title={t("notifications.shareRecentActivity")}
          description={t("notifications.shareRecentActivityDescription")}
          checked={settings.shareRecentActivity}
          onChange={(checked) => {
            settings.setShareRecentActivity(checked);
            void settings.sync();
            void queryClient.invalidateQueries({
              queryKey: ["user-recent-activities"],
            });
          }}
        />
        <SettingsActionRow
          title={t("notifications.clearRecentActivity")}
          description={t("notifications.clearRecentActivityDescription")}
          actionLabel={t("notifications.clearRecentActivityAction")}
          actionColor="danger"
          onPress={confirmClearHistory}
        />
      </SettingsSection>
      <MusicPresenceSettings />
    </>
  );
});

export const AppBlockedUsersSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const blocked = app.relationships.blocked;

  useEffect(() => {
    void app.relationships.resolveAll(true);
  }, [app.relationships]);

  useEffect(() => {
    for (const relationship of blocked) {
      const userId = relationship.otherUserIdForMe;
      if (userId) void app.users.resolve(userId);
    }
  }, [app.users, blocked]);

  return (
    <SettingsSection>
      {blocked.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t("privacy.blockedUsersEmpty")}
        </Typography>
      ) : (
        blocked.map((relationship) => {
          const userId = relationship.otherUserIdForMe;
          const user = userId ? app.users.get(userId) : null;
          if (!userId) return null;

          return (
            <Box
              key={relationship.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Box
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                  flex: 1,
                  minWidth: 0,
                }}
              >
                {user ? <UserAvatar user={user} size="sm" /> : null}
                <Typography level="body-sm" truncate="single">
                  {user?.displayName ?? userId}
                </Typography>
              </Box>
              <Button
                variant="outlined"
                size="sm"
                color="neutral"
                onPress={() => void app.relationships.unblockUser(userId)}
              >
                {t("chat:contextMenu.unblock")}
              </Button>
            </Box>
          );
        })
      )}
    </SettingsSection>
  );
});
