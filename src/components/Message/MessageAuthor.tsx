import { missingAuthorKey } from "@utils/missingAuthor";
import { RoleIcon } from "@components/Role/RoleIcon";
import { BotTag } from "@components/User/BotTag";
import { UserProfileTrigger } from "@components/Profile/UserProfileTrigger";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { MessageLike } from "@stores/objects/Message";
import type { Space } from "@stores/objects/Space";
import {
  getMessageAuthorColor,
  isSystemMessageType,
  isSystemUser,
} from "@mutualzz/client";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import {
  resolveNameStyle,
  withRoleNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";

interface Props {
  message: MessageLike;
  space?: Space | null;
}

export const MessageAuthor = observer(({ message, space }: Props) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const author = message.author;
  if (!author) {
    return <Typography>{t(missingAuthorKey(message))}</Typography>;
  }

  if (isSystemUser(author) && !isSystemMessageType(message.type)) {
    return <Typography>{t("unknown")}</Typography>;
  }

  const member = space && author.id ? space.members.get(author.id) : undefined;
  const primaryTextColor = theme.typography.colors.primary;
  const nameColor = getMessageAuthorColor({
    showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
    primaryTextColor,
    roleColor: member?.highestRole?.color,
    accentColor: app.users.get(author.id)?.accentColor ?? author.accentColor,
  });
  const displayName = member?.displayName ?? author.displayName;
  const pronouns = author.pronouns;
  const channel = message.channel;
  const isOriginalPoster =
    !!channel?.isForumPost && channel.thread?.ownerId === message.authorId;

  return (
    <UserProfileTrigger user={author} member={member}>
      <Box
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          flexShrink: 1,
          minWidth: 0,
        }}
      >
        <UserDisplayName
          userId={author.id}
          nameStyle={withRoleNameStyle(
            app.settings?.showRoleColorsInMessages
              ? member?.highestRole?.nameStyle
              : null,
            resolveNameStyle(member, app.users.get(author.id) ?? author),
            !!member?.highestRole?.overridesMemberStyle,
          )}
          fallbackColor={String(nameColor)}
          truncate="single"
          style={{ flexShrink: 1, color: nameColor }}
        >
          {displayName}
        </UserDisplayName>
        <BotTag user={author} />
        <RoleIcon role={member?.iconRole} />
        {isOriginalPoster ? (
          <Box
            px={1}
            accessible
            accessibilityLabel={t("forum.originalPoster")}
            style={{
              borderRadius: 4,
              backgroundColor: formatColor(theme.colors.primary, {
                alpha: 18,
                format: "hexa",
              }),
            }}
          >
            <Typography
              level="body-xs"
              weight={700}
              style={{ color: theme.colors.primary }}
            >
              {t("forum.originalPosterShort")}
            </Typography>
          </Box>
        ) : null}
        {pronouns ? (
          <>
            <Typography level="body-sm" textColor="muted">
              ·
            </Typography>
            <Typography level="body-sm" textColor="muted" truncate="single">
              {pronouns}
            </Typography>
          </>
        ) : null}
      </Box>
    </UserProfileTrigger>
  );
});
