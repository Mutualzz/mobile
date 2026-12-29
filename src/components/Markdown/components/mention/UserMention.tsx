import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  resolveNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useAppStore } from "@hooks/useStores";
import { useUserActions } from "@hooks/useUserActions";
import type { Snowflake } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  userId: Snowflake;
  spaceId?: Snowflake | null;
}

export const UserMention = observer(({ userId, spaceId }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const openUserProfile = useOpenUserProfile();
  const userActions = useUserActions();

  const space =
    spaceId === undefined
      ? (app.spaces.active ?? undefined)
      : spaceId
        ? app.spaces.get(spaceId)
        : undefined;
  const user = app.users.get(userId);
  const member = space?.members.get(userId);

  useEffect(() => {
    if (app.isGatewayReady && !user) app.linkResolver.requestUser(userId);
  }, [app, app.isGatewayReady, userId, user]);

  if (!user) {
    return (
      <LinkPill>
        <Typography level="body-sm" textColor="secondary">
          @{t(app.linkResolver.missingUserKey(userId))}
        </Typography>
      </LinkPill>
    );
  }

  const label = member?.displayName || user.displayName || t("deletedUser");

  return (
    <LinkPill
      accessibilityLabel={`@${label}`}
      onOpen={() => openUserProfile(user, member)}
      onLongPress={() => userActions.open({ user, space, member })}
    >
      <UserAvatar user={user} member={member} size={16} />
      <UserDisplayName
        userId={user.id}
        nameStyle={resolveNameStyle(member, user)}
        fallbackColor={String(theme.typography.colors.primary)}
        level="body-sm"
      >
        @{label}
      </UserDisplayName>
    </LinkPill>
  );
});
