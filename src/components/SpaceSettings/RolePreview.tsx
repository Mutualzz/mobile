import { RoleIconImage } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import type { RoleEditable } from "@components/SpaceSettings/roleEditable";
import {
  resolveRoleIconPreview,
  type RoleIconChange,
} from "@components/SpaceSettings/RoleIconPicker";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { UserAvatar } from "@components/User/UserAvatar";
import { UserDisplayName } from "@components/User/UserDisplayName";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

interface Props {
  role: Role;
  changes: RoleEditable;
  iconChange: RoleIconChange | null;
}

export const RolePreview = observer(({ role, changes, iconChange }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const account = app.account;

  if (!account) return null;

  const iconPreview = resolveRoleIconPreview(role, iconChange);
  const name = (
    <Box style={styles.nameRow}>
      <UserDisplayName
        userId={account.id}
        nameStyle={{
          color: changes.gradient ?? changes.color,
          effect: changes.effect,
          effectColor: changes.effectColor,
        }}
        fallbackColor={changes.color}
        level="label-sm"
        truncate="single"
        style={{ flexShrink: 1 }}
      >
        {account.displayName}
      </UserDisplayName>
      <RoleIconImage
        imageUrl={iconPreview.imageUrl}
        unicodeEmoji={iconPreview.unicodeEmoji}
        size={16}
      />
    </Box>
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
          <Box style={styles.nameRow}>
            {changes.hoist ? (
              <RoleName
                name={changes.name}
                spaceId={role.spaceId}
                level="label-xs"
              />
            ) : (
              <Typography level="label-xs" truncate="single">
                {t("roles.preview.online")}
              </Typography>
            )}
            <Typography level="label-xs">{" - 1"}</Typography>
          </Box>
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
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
  },
  member: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
});
