import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import {
  SettingsScroll,
  SettingsSection,
  SettingsActionRow,
} from "@components/UserSettings/SettingsField";
import { useAccountSheets } from "@components/UserSettings/AccountPages";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { createColor, formatColor } from "@mutualzz/ui-core";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { maskEmail } from "@mutualzz/client";

const MyAccountSettings = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const {
    openEmailVerify,
    openEmailChange,
    openUsernameChange,
    openDeleteAccount,
  } = useAccountSheets();
  const account = app.account;
  const [hideEmail, setHideEmail] = useState(true);

  const { mutate: sendEmailVerification, isPending: sendingCode } = useMutation(
    {
      mutationKey: ["emailVerification", account?.id],
      mutationFn: () => app.rest.post("/@me/send-email-code"),
      onSuccess: openEmailVerify,
    },
  );

  const { mutate: sendConfirmEmail, isPending: confirmingEmail } = useMutation({
    mutationKey: ["confirmEmail", account?.id],
    mutationFn: () => {
      if (!account?.flags.has("Verified")) return Promise.resolve();
      return app.rest.post("/@me/confirm-email");
    },
    onSuccess: openEmailChange,
  });

  if (!account) return null;

  const onSuccessColor = formatColor(theme.typography.colors.primary, {
    negate: createColor(theme.colors.success).isLight(),
  });

  const isVerified = account.flags.has("Verified");

  return (
    <SettingsScreen title={t("pages.myAccount")} contentStyle={{ flex: 1 }}>
      <SettingsScroll>
        <SettingsSection>
          <SettingsActionRow
            title={t("account.displayName")}
            description={account.globalName ?? t("account.notSet")}
            actionLabel={t("account.edit")}
            onPress={() => navigate("/settings/profile")}
          />
          <SettingsActionRow
            title={t("account.username")}
            description={account.username}
            actionLabel={t("account.edit")}
            onPress={openUsernameChange}
          />
          <SettingsActionRow
            title={t("account.email")}
            description={
              <Box style={{ gap: 5 }}>
                {!isVerified && (
                  <Typography level="body-sm" color="danger">
                    {t("account.unverified")}
                  </Typography>
                )}
                <Box
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 5,
                    flexWrap: "wrap",
                  }}
                >
                  <Typography level="body-sm">
                    {hideEmail && isVerified
                      ? maskEmail(account.email ?? "")
                      : (account.email ?? t("account.notSet"))}
                  </Typography>
                  {isVerified ? (
                    <Pressable
                      onPress={() => setHideEmail((value) => !value)}
                      accessibilityRole="button"
                    >
                      <Typography level="body-xs" color="info">
                        {hideEmail ? t("account.show") : t("account.hide")}
                      </Typography>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => sendEmailVerification()}
                      disabled={sendingCode}
                      accessibilityRole="button"
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 16,
                        backgroundColor: theme.colors.success,
                      }}
                    >
                      <Typography
                        level="body-xs"
                        style={{ color: onSuccessColor }}
                      >
                        {t("account.verify")}
                      </Typography>
                    </Pressable>
                  )}
                </Box>
              </Box>
            }
            actionLabel={t("account.edit")}
            actionDisabled={confirmingEmail}
            onPress={() => sendConfirmEmail()}
          />
        </SettingsSection>

        <SettingsSection>
          <SettingsActionRow
            title={t("onboarding.runAgain")}
            description={t("onboarding.runAgainHint")}
            actionLabel={t("onboarding.runAgainAction")}
            onPress={() =>
              navigate({ pathname: "/onboarding", params: { again: "true" } })
            }
          />
        </SettingsSection>

        <SettingsSection title={t("account.dangerZone")}>
          <SettingsActionRow
            title={t("account.deleteAccount")}
            description={t("account.dangerZoneDescription")}
            actionLabel={t("account.deleteAccount")}
            actionColor="danger"
            onPress={openDeleteAccount}
          />
        </SettingsSection>
      </SettingsScroll>
    </SettingsScreen>
  );
};

export default observer(MyAccountSettings);
