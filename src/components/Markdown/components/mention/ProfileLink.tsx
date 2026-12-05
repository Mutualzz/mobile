import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { UserAvatar } from "@components/User/UserAvatar";
import { useLinkNavigation } from "@hooks/useLinkNavigation";
import { useAppStore } from "@hooks/useStores";
import { useUserActions } from "@hooks/useUserActions";
import type { Snowflake } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { CaretRightIcon, IdentificationCardIcon } from "phosphor-react-native";
import { useEffect } from "react";

interface Props {
  username: string;
  spaceId?: Snowflake;
}

export const ProfileLink = observer(({ username, spaceId }: Props) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { openProfile } = useLinkNavigation();
  const userActions = useUserActions();
  const user = app.users.findByUsername(username);
  const space = spaceId ? app.spaces.get(spaceId) : undefined;
  const member = user && space ? space.members.get(user.id) : undefined;
  const isLoaded = !!user;
  const iconColor = String(theme.typography.colors.primary);
  const label = member?.displayName || user?.displayName || username;

  useEffect(() => {
    if (app.isGatewayReady && !isLoaded) app.linkResolver.requestUser(username);
  }, [app, app.isGatewayReady, isLoaded, username]);

  return (
    <LinkPill
      accessibilityLabel={label}
      onOpen={() => void openProfile(username, spaceId)}
      onLongPress={
        user ? () => userActions.open({ user, space, member }) : undefined
      }
    >
      {user ? <UserAvatar user={user} member={member} size={16} /> : null}
      <Typography level="body-sm">{label}</Typography>
      <CaretRightIcon size={10} color={iconColor} />
      <IdentificationCardIcon weight="fill" size={14} color={iconColor} />
    </LinkPill>
  );
});
