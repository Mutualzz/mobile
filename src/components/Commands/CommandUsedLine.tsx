import {
  ReplyConnectorArea,
  ReplyConnectorLine,
  ReplyContent,
  ReplySection,
} from "@components/Message/MessageBase";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  resolveNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useAppStore } from "@hooks/useStores";
import {
  type APIMessageInteraction,
  ApplicationCommandType,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { Trans, useTranslation } from "react-i18next";

interface Props {
  interaction: APIMessageInteraction;
  space?: Space | null;
  compact?: boolean;
}

export const CommandUsedLine = observer(
  ({ interaction, space, compact }: Props) => {
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const app = useAppStore();
    const openProfile = useOpenUserProfile();
    const {
      userId,
      commandName,
      commandType = ApplicationCommandType.Slash,
    } = interaction;
    const user = app.users.get(userId);
    const member = space?.members.get(userId);
    const name =
      member?.displayName ??
      user?.displayName ??
      t(app.linkResolver.missingUserKey(userId));
    const isLoaded = !!user;

    useEffect(() => {
      if (app.isGatewayReady && !isLoaded) app.linkResolver.requestUser(userId);
    }, [app, app.isGatewayReady, isLoaded, userId]);

    return (
      <ReplySection>
        <ReplyConnectorArea>
          <ReplyConnectorLine />
        </ReplyConnectorArea>
        <ReplyContent>
          {!compact && <UserAvatar user={user} member={member} size="sm" />}
          <Typography
            textColor="muted"
            level="body-xs"
            truncate="single"
            style={{ flexShrink: 1 }}
          >
            <Trans
              t={t}
              i18nKey="commands.used"
              values={{
                command:
                  commandType === ApplicationCommandType.Slash
                    ? `/${commandName}`
                    : commandName,
              }}
              components={{
                name: (
                  <UserDisplayName
                    userId={userId}
                    nameStyle={user ? resolveNameStyle(member, user) : null}
                    level="body-xs"
                    onPress={user ? () => openProfile(user, member) : undefined}
                  >
                    {name}
                  </UserDisplayName>
                ),
                command: (
                  <Typography
                    level="body-xs"
                    weight={600}
                    style={{
                      color: theme.colors.primary,
                      backgroundColor: formatColor(theme.colors.primary, {
                        alpha: 18,
                        format: "hexa",
                      }),
                    }}
                  />
                ),
              }}
            />
          </Typography>
        </ReplyContent>
      </ReplySection>
    );
  },
);
