import { useState } from "react";
import { CosmeticNameplate } from "@components/Cosmetics/CosmeticNameplate";
import { useGroupDMActions } from "@components/DMChannel/GroupDMActionsPage";
import { UserTypingTrio } from "@components/UserTypingTrio";
import { DMChannelIcon } from "@components/DMChannel/DMChannelIcon";
import { SmallActivityStatus } from "@components/SmallActivityStatus";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { Paper } from "@components/Paper";
import { useUserRowStyle } from "@components/userRowStyle";
import { dmChannelTitle } from "@utils/dmChannelTitle";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { useUserActions } from "@hooks/useUserActions";
import { ChannelType, type PresencePayload } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { BellSlashIcon, ChatCircleSlashIcon } from "phosphor-react-native";
import type { Channel } from "@stores/objects/Channel";
import { useMePathname } from "@hooks/useMePathname";
import { observer } from "mobx-react-lite";
import { Keyboard, Pressable } from "react-native";
import { useTranslation } from "react-i18next";
import { UserDisplayName } from "@components/User/UserDisplayName";

const AVATAR_SIZE = 40;

interface Props {
  channel: Channel;
}

export const DMChannelItem = observer(({ channel }: Props) => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const pathname = useMePathname();
  const { theme } = useTheme();
  const rowStyle = useUserRowStyle();
  const { open: openUserActions } = useUserActions();
  const openGroupActions = useGroupDMActions();

  const [pressed, setPressed] = useState(false);
  const active = app.channels.activeId === channel.id;
  const chatVisible =
    active && app.chatPanels["@me"] === "chat" && pathname !== "/@me/friends";
  const meId = app.account?.id;
  const recipient = channel.dmRecipient;
  const recipients = channel.dmRecipientsList;

  const readState = app.readStates.get(channel.id);
  const isUnread = readState?.isUnread ?? false;
  const mentionCount = readState?.displayMentionCount ?? 0;
  const isNotificationMuted = readState?.isNotificationMuted ?? false;

  const relationship =
    channel.type === ChannelType.DM && recipient
      ? app.relationships.getForMe(recipient.id)
      : null;
  const iBlockedThem =
    !!relationship?.isBlocked && relationship.userId === meId;

  const title = dmChannelTitle(channel, t, tCommon);

  let preview: PresencePayload | string | null | undefined = null;
  try {
    if (app.calls.isRingingForMe(channel.id)) preview = t("call.incoming");
    else if (app.calls.isOutgoing(channel.id)) preview = t("call.calling");
    else if (app.calls.isActive(channel.id)) {
      const inThisCall =
        app.voice.currentChannelId === channel.id &&
        app.voice.connectionStatus !== "idle";
      preview = inThisCall ? t("call.inCall") : t("call.active");
    } else if (channel.isGroupDM)
      preview = `${recipients.length} ${t("groupDm.manage.members")}`;
    else if (recipient) preview = app.presence.get(recipient.id);
  } catch {
    if (recipient) preview = app.presence.get(recipient.id);
  }

  const openChannel = () => {
    Keyboard.dismiss();
    app.setChatPanel("@me", "chat");
    app.channels.setActive(channel.id);
    app.channels.setMostRecentChannelForSpace("@me", channel.id);
    navigate(`/@me/${channel.id}`);
  };

  const accessibilityLabel = [
    title,
    mentionCount > 0
      ? t("a11y.mentionsCount", { value: mentionCount })
      : isUnread
        ? t("a11y.unread")
        : null,
    iBlockedThem ? t("blocked") : null,
  ]
    .filter(Boolean)
    .join(", ");

  const rowOpacity = iBlockedThem
    ? 0.6
    : isNotificationMuted && !active
      ? 0.6
      : 1;

  return (
    <Pressable
      onPress={openChannel}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onLongPress={
        channel.type === ChannelType.DM && recipient
          ? () => openUserActions({ user: recipient, insideDMs: true })
          : channel.isGroupDM
            ? () => openGroupActions(channel)
            : undefined
      }
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
    >
      <Paper
        variant={active ? "soft" : "plain"}
        surfaceRole={active && theme.backgroundImageUrl ? "card" : undefined}
        color={active ? theme.typography.colors.primary : undefined}
        style={{
          ...rowStyle,
          borderRadius: 6,
          marginBottom: 4,
          opacity: rowOpacity,
        }}
      >
        {channel.type === ChannelType.DM && recipient && (
          <CosmeticNameplate
            userId={recipient.id}
            pressed={pressed}
            active={active}
            radius={6}
          />
        )}
        <DMChannelIcon channel={channel} size={AVATAR_SIZE} presence />

        <Box style={{ flex: 1, minWidth: 0 }}>
          <Box
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              minWidth: 0,
            }}
          >
            <UserDisplayName
              userId={recipient?.id}
              nameStyle={
                channel.type === ChannelType.DM
                  ? recipient?.displayNameStyle
                  : null
              }
              containerStyle={{ flexShrink: 1, minWidth: 0 }}
              level="label-sm"
              textColor="secondary"
              weight={isUnread || active ? 700 : 600}
              truncate="single"
              style={{ flexShrink: 1 }}
            >
              {title}
            </UserDisplayName>
            {channel.type === ChannelType.DM &&
              recipient &&
              app.typing.isUserTyping(channel.id, recipient.id) && (
                <UserTypingTrio user={recipient} />
              )}
          </Box>
          {preview &&
            (typeof preview === "string" ? (
              <Typography level="body-xs" textColor="muted" truncate="single">
                {preview}
              </Typography>
            ) : (
              <SmallActivityStatus
                userId={recipient?.id}
                presence={preview}
                showStatus
              />
            ))}
        </Box>

        {!chatVisible &&
          (isNotificationMuted ? (
            <BellSlashIcon
              size={14}
              weight="fill"
              color={theme.typography.colors.muted}
            />
          ) : (
            <UnreadIndicator mentionCount={mentionCount} unread={isUnread} />
          ))}
        {iBlockedThem && (
          <ChatCircleSlashIcon
            size={16}
            color={theme.typography.colors.muted}
          />
        )}
      </Paper>
    </Pressable>
  );
});
