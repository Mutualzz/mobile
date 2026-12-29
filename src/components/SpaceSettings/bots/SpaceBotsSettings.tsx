import { Button } from "@components/Button";
import { MemberKickPage } from "@components/SpaceSettings/MemberKickPage";
import { BotTag } from "@components/User/BotTag";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  SettingsScroll,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { useSheet } from "@hooks/useSheet";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { useBotCommandPermissionsSheet } from "./BotCommandPermissionsPages";

interface BotRowProps {
  space: Space;
  role: Role;
}

const BotRow = observer(({ space, role }: BotRowProps) => {
  const { t } = useTranslation("space");
  const { show } = useSheet();
  const openCommandPermissions = useBotCommandPermissionsSheet();
  const { botUserId } = role;
  const me = space.members.me;
  const member = botUserId ? space.members.get(botUserId) : undefined;
  const botName = member?.displayName ?? role.name;
  const canManage = !!me?.hasPermission("ManageSpace");
  const canRemove = !!member && !!me?.canManageMember(member, "KickMembers");

  const confirmRemove = (bot: SpaceMember) =>
    show(<MemberKickPage space={space} member={bot} />, {
      key: `remove-bot-${bot.userId}`,
      title: t("moderation.kickFromSpaceTitle", {
        name: bot.user?.displayName ?? botName,
      }),
    });

  return (
    <Box gap={2}>
      <Box flexDirection="row" alignItems="center" gap={3}>
        <UserAvatar user={member?.user} member={member} size="md" />
        <Box
          flexDirection="row"
          alignItems="center"
          gap={1}
          flex={1}
          minWidth={0}
        >
          <Typography
            level="body-md"
            weight={500}
            truncate="single"
            style={{ flexShrink: 1 }}
          >
            {botName}
          </Typography>
          <BotTag user={member?.user} />
        </Box>
      </Box>
      {canManage || canRemove ? (
        <Box flexDirection="row" flexWrap="wrap" gap={2}>
          {canManage && botUserId ? (
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              onPress={() =>
                openCommandPermissions({
                  space,
                  applicationId: botUserId,
                  botName,
                })
              }
            >
              {t("bots.commandPermissions.manage")}
            </Button>
          ) : null}
          {canRemove && member ? (
            <Button
              size="sm"
              variant="outlined"
              color="danger"
              onPress={() => confirmRemove(member)}
            >
              {t("bots.remove")}
            </Button>
          ) : null}
        </Box>
      ) : null}
    </Box>
  );
});

interface Props {
  space: Space;
}

export const SpaceBotsSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const botRoles = space.roles.byHierarchy.filter((role) => role.botUserId);

  return (
    <SettingsScroll>
      <SettingsSection description={t("bots.description")}>
        {botRoles.length === 0 ? (
          <Box py={6}>
            <Typography textColor="muted" style={{ textAlign: "center" }}>
              {t("bots.empty")}
            </Typography>
          </Box>
        ) : null}
        {botRoles.map((role) => (
          <BotRow key={role.id} space={space} role={role} />
        ))}
      </SettingsSection>
    </SettingsScroll>
  );
});
