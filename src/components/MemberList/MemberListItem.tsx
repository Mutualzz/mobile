import { RoleIcon } from "@components/Role/RoleIcon";
import {
  CosmeticNameplate,
  useNameplateSpec,
} from "@components/Cosmetics/CosmeticNameplate";
import { SmallActivityStatus } from "@components/SmallActivityStatus";
import { Paper } from "@components/Paper";
import { UserTypingTrio } from "@components/UserTypingTrio";
import { BotTag } from "@components/User/BotTag";
import { UserAvatar } from "@components/User/UserAvatar";
import { useUserRowStyle } from "@components/userRowStyle";
import { useAppStore } from "@hooks/useStores";
import { Box, useTheme } from "@mutualzz/ui-native";
import { CrownSimpleIcon, ScrollIcon, TimerIcon } from "phosphor-react-native";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { Pressable } from "react-native";
import {
  resolveNameStyle,
  withRoleNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";

interface Props {
  member: SpaceMember;
  space?: Space | null;
  channelId?: string | null;
  isOwner?: boolean;
  onOpenActions?: (userId: string) => void;
  onOpenProfile?: (userId: string) => void;
}

export const MemberListItem = observer(
  ({
    member,
    space,
    channelId,
    isOwner,
    onOpenActions,
    onOpenProfile,
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t: tSpace } = useTranslation("space");
    const rowStyle = useUserRowStyle();
    const user = member.user;
    const [pressed, setPressed] = useState(false);
    const nameplateSpec = useNameplateSpec(member.userId, member);
    const presence = app.presence.get(member.userId);
    const activeChannelId = channelId ?? app.channels.activeId;
    const isTyping =
      !!activeChannelId &&
      app.typing.isUserTyping(activeChannelId, member.userId);
    const isOffline = presence?.status === "offline";
    const viewer = (space ?? member.space)?.members.me;
    const showTimeout =
      member.isTimedOut &&
      !!member.timeoutUntil &&
      !!viewer &&
      (viewer.userId === member.userId ||
        viewer.hasPermission("ModerateMembers"));
    const nameColor =
      member.highestRole?.color ??
      (pressed ? theme.typography.colors.primary : "#99aab5");

    if (!user) return null;

    const canOpenActions = !!space && !!onOpenActions;

    return (
      <Pressable
        onPress={onOpenProfile ? () => onOpenProfile(member.userId) : undefined}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onLongPress={
          canOpenActions ? () => onOpenActions?.(member.userId) : undefined
        }
      >
        <Paper
          variant={pressed && !nameplateSpec ? "soft" : "plain"}
          style={[rowStyle, isOffline && !pressed ? { opacity: 0.5 } : null]}
        >
          <CosmeticNameplate
            userId={member.userId}
            member={member}
            pressed={pressed}
            radius={Number(rowStyle.borderRadius ?? 0)}
          />
          <UserAvatar user={user} member={member} size="md" badge />
          <Box style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Box
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                minWidth: 0,
              }}
            >
              <Box
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  minWidth: 0,
                }}
              >
                <UserDisplayName
                  userId={member.userId}
                  nameStyle={withRoleNameStyle(
                    member.highestRole?.nameStyle,
                    resolveNameStyle(member, member.user),
                    !!member.highestRole?.overridesMemberStyle,
                  )}
                  fallbackColor={String(nameColor)}
                  containerStyle={{ flexShrink: 1, minWidth: 0 }}
                  level="label-sm"
                  truncate="single"
                  style={{ flexShrink: 1, color: nameColor }}
                >
                  {member.displayName}
                </UserDisplayName>
                <BotTag user={user} />
                <RoleIcon role={member.iconRole} size={16} />
                {isTyping && <UserTypingTrio user={user} member={member} />}
              </Box>
              {isOwner && (
                <CrownSimpleIcon
                  size={14}
                  color={theme.colors.warning}
                  weight="fill"
                />
              )}
              {showTimeout && (
                <Box
                  accessible
                  accessibilityLabel={tSpace("moderation.timedOutUntil", {
                    date: dayjs(member.timeoutUntil).format(
                      "MMM D, YYYY h:mm A",
                    ),
                  })}
                >
                  <TimerIcon
                    size={14}
                    color={theme.colors.danger}
                    weight="fill"
                  />
                </Box>
              )}
              {member.showsPendingRulesBadge && (
                <Box
                  accessible
                  accessibilityLabel={tSpace("moderation.pendingRules")}
                >
                  <ScrollIcon
                    size={14}
                    color={theme.colors.warning}
                    weight="fill"
                  />
                </Box>
              )}
            </Box>
            {presence ? (
              <SmallActivityStatus userId={member.userId} presence={presence} />
            ) : null}
          </Box>
        </Paper>
      </Pressable>
    );
  },
);
