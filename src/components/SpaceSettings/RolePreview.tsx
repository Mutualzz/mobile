import type { RoleEditable } from "@components/SpaceSettings/roleEditable";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

interface Props {
  changes: RoleEditable;
}

export const RolePreview = observer(({ changes }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const account = app.account;

  if (!account) return null;

  const groupName = changes.hoist ? changes.name : t("roles.preview.online");
  const name = (
    <Typography
      level="label-sm"
      truncate="single"
      style={{ color: changes.color ?? undefined }}
    >
      {account.displayName}
    </Typography>
  );

  return (
    <SettingsCard title={t("roles.preview.title")}>
      <Box style={styles.columns}>
        <Box style={styles.column}>
          <Typography level="body-xs" textColor="muted">
            {t("roles.preview.chat")}
          </Typography>
          <Box style={styles.message}>
            <UserAvatar user={account} size={40} />
            <Box style={styles.messageText}>
              {name}
              <Typography level="body-sm">
                {t("roles.preview.message")}
              </Typography>
            </Box>
          </Box>
        </Box>
        <Box style={styles.column}>
          <Typography level="body-xs" textColor="muted">
            {t("roles.preview.memberList")}
          </Typography>
          <Typography level="label-xs" truncate="single">
            {`${groupName} - 1`}
          </Typography>
          <Box style={styles.member}>
            <UserAvatar user={account} size={32} badge />
            <Box style={styles.messageText}>{name}</Box>
          </Box>
        </Box>
      </Box>
    </SettingsCard>
  );
});

const styles = StyleSheet.create({
  columns: {
    flexDirection: "row",
    gap: 24,
  },
  column: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  message: {
    flexDirection: "row",
    gap: 12,
    minWidth: 0,
  },
  messageText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  member: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
});
