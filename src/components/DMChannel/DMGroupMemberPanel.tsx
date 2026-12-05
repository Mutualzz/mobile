import { Paper } from "@components/Paper";
import { MembersPanelBackButton } from "@components/Navigation/MembersPanelBackButton";
import { Screen, ScreenHeader } from "@components/Screen/Screen";
import { SmallActivityStatus } from "@components/SmallActivityStatus";
import { UserAvatar } from "@components/User/UserAvatar";
import { useUserRowStyle } from "@components/userRowStyle";
import { useChatMembersFocusTarget } from "@contexts/ChatPanels.context";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useAppStore } from "@hooks/useStores";
import { useUserActions } from "@hooks/useUserActions";
import {
  Box,
  Typography,
  scaledLayoutSize,
  useFontScale,
  useTheme,
} from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { User } from "@stores/objects/User";
import { observer } from "mobx-react-lite";
import { CrownSimpleIcon, UsersIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const HEADER_ICON_SIZE = 20;
const ROW_GAP = 4;

interface Props {
  channel: Channel;
}

interface ItemProps {
  user: User;
  channelId: string;
  isOwner: boolean;
  onOpenProfile: (user: User) => void;
  onOpenActions: (user: User) => void;
}

const DMGroupMemberItem = observer(
  ({ user, channelId, isOwner, onOpenProfile, onOpenActions }: ItemProps) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const { theme } = useTheme();
    const rowStyle = useUserRowStyle();
    const [pressed, setPressed] = useState(false);
    const presence = app.presence.get(user.id);
    const isTyping = app.typing.isUserTyping(channelId, user.id);
    const isOffline = presence?.status === "offline";

    return (
      <Pressable
        onPress={() => onOpenProfile(user)}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onLongPress={() => onOpenActions(user)}
      >
        <Paper
          variant="plain"
          style={[rowStyle, isOffline && !pressed ? { opacity: 0.5 } : null]}
        >
          <UserAvatar user={user} size="md" badge typing={isTyping} />
          <Box style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Box
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                minWidth: 0,
              }}
            >
              <Typography
                level="body-sm"
                truncate="single"
                style={{ flex: 1, color: theme.typography.colors.primary }}
              >
                {user.displayName}
              </Typography>
              {isOwner && (
                <View collapsable={false} accessibilityLabel={t("owner")}>
                  <CrownSimpleIcon
                    size={14}
                    color={theme.colors.warning}
                    weight="fill"
                  />
                </View>
              )}
            </Box>
            {presence ? (
              <SmallActivityStatus userId={user.id} presence={presence} />
            ) : null}
          </Box>
        </Paper>
      </Pressable>
    );
  },
);

export const DMGroupMemberPanel = observer(({ channel }: Props) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const fontScale = useFontScale();
  const insets = useSafeAreaInsets();
  const membersFocusTarget = useChatMembersFocusTarget();
  const openUserProfile = useOpenUserProfile();
  const { open: openUserActions } = useUserActions();
  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const headerIconSize = scaledLayoutSize(HEADER_ICON_SIZE, fontScale, 1.35);

  const recipients = channel.dmRecipientsList;
  const sortedRecipients = [...recipients].sort((left, right) => {
    const leftRank = app.presence.get(left.id)?.status === "online" ? 0 : 1;
    const rightRank = app.presence.get(right.id)?.status === "online" ? 0 : 1;
    return leftRank - rightRank;
  });

  const openActions = useCallback(
    (user: User) => openUserActions({ user, groupChannel: channel }),
    [channel, openUserActions],
  );

  return (
    <Screen
      surfaceRole={hasWallpaper ? "chrome" : undefined}
      elevation={hasWallpaper ? 0 : undefined}
      style={{
        flexDirection: "column",
        width: "100%",
        flex: 1,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
      }}
    >
      <ScreenHeader
        elevation={hasWallpaper ? 0 : undefined}
        style={{
          borderLeftWidth: 0,
          borderRightWidth: 0,
          borderTopWidth: 0,
          ...(hasWallpaper ? { backgroundColor: "transparent" } : null),
        }}
      >
        <MembersPanelBackButton />
        <View
          ref={membersFocusTarget}
          accessible
          accessibilityRole="header"
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: "row",
            alignItems: "center",
            gap: scaledLayoutSize(8, fontScale, 1.25),
          }}
        >
          <UsersIcon
            weight="fill"
            size={headerIconSize}
            color={theme.typography.colors.primary}
          />
          <Typography level="title-sm" weight={700} numberOfLines={1}>
            {t("mentions.members")}
          </Typography>
          <Typography level="body-sm" textColor="muted" numberOfLines={1}>
            {String(recipients.length)}
          </Typography>
        </View>
      </ScreenHeader>

      <ScrollView
        key={channel.id}
        style={{ flex: 1, minHeight: 0 }}
        contentContainerStyle={{
          paddingTop: 8,
          paddingHorizontal: 8,
          paddingBottom: 24 + insets.bottom,
          gap: ROW_GAP,
        }}
      >
        {sortedRecipients.map((user) => (
          <DMGroupMemberItem
            key={user.id}
            user={user}
            channelId={channel.id}
            isOwner={channel.ownerId === user.id}
            onOpenProfile={openUserProfile}
            onOpenActions={openActions}
          />
        ))}
      </ScrollView>
    </Screen>
  );
});
