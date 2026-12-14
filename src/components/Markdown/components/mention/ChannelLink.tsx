import { ChannelName } from "@components/Channel/ChannelName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { useChannelActions } from "@components/Channel/ChannelActionsPage";
import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { useLinkNavigation } from "@hooks/useLinkNavigation";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { CaretRightIcon, ChatCircleIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

interface Props {
  channelId: Snowflake;
  messageId?: Snowflake;
  isDM?: boolean;
}

export const ChannelLink = observer(
  ({ channelId, messageId, isDM = false }: Props) => {
    const { t } = useTranslation("chat");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { theme } = useTheme();
    const { openChannelMessage } = useLinkNavigation();
    const openChannelActions = useChannelActions();

    const channel = app.channels.get(channelId);
    const isDMMessage =
      !!messageId && !!channel && (channel.isDM || channel.isGroupDM);
    const canView =
      isDMMessage ||
      (!!channel?.canRedirect &&
        (channel.space?.members.me?.canViewChannel(channel) ?? false));
    const visibleChannel = canView ? channel : null;
    const visibleSpace = visibleChannel?.space;
    const isClosedDM = isDM && !channel;
    const isAvailable = !!visibleChannel || isClosedDM;
    const iconColor = String(theme.typography.colors.primary);

    const label =
      (visibleChannel?.searchableName
        ? markdownToPlainText(visibleChannel.searchableName)
        : null) ??
      (isDM
        ? tCommon("notifications.directMessage")
        : t("mentions.channelNoAccess"));

    return (
      <LinkPill
        accessibilityLabel={label}
        onOpen={
          isAvailable
            ? () => void openChannelMessage(channelId, messageId, isDM)
            : undefined
        }
        onLongPress={
          visibleChannel && visibleSpace
            ? () => openChannelActions(visibleSpace, visibleChannel)
            : undefined
        }
      >
        {visibleChannel ? (
          <ChannelIcon
            type={visibleChannel.type}
            isForumPost={visibleChannel.isForumPost}
            size={14}
          />
        ) : null}
        {visibleChannel?.space && visibleChannel.name ? (
          <ChannelName
            name={visibleChannel.name}
            spaceId={visibleChannel.spaceId}
            level="body-sm"
            textColor="primary"
          />
        ) : (
          <Typography
            level="body-sm"
            textColor={isAvailable ? "primary" : "secondary"}
          >
            {label}
          </Typography>
        )}
        {isAvailable && messageId ? (
          <>
            <CaretRightIcon size={10} color={iconColor} />
            <ChatCircleIcon weight="fill" size={14} color={iconColor} />
          </>
        ) : null}
      </LinkPill>
    );
  },
);
