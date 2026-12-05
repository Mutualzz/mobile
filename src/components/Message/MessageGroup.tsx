import { MessageType } from "@mutualzz/types";
import type { MessageGroup as MessageGroupType } from "@stores/Message.store";
import { Box, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { ProhibitIcon } from "phosphor-react-native";
import { BlockedMessagesNotice } from "./BlockedMessagesNotice";
import { Message } from "./Message";
import { MessageBase, MessageContent, MessageInfo } from "./MessageBase";
import { MessageDateSeparator } from "./MessageDateSeparator";
import { SystemMessage } from "./SystemMessage";
import { useAppStore } from "@hooks/useStores";
import {
  getMessageLayoutStyles,
  shouldShowMessageAvatar,
} from "@utils/messageLayout";

interface Props {
  group: MessageGroupType;
  highlightedMessageId?: string | null;
}

export const MessageGroup = observer(
  ({ group, highlightedMessageId }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { messages } = group;
    const messageDisplay = app.settings?.messageDisplay ?? "default";
    const uiDensity = app.settings?.uiDensity ?? "default";
    const compact = messageDisplay === "compact";
    const layoutStyles = getMessageLayoutStyles(messageDisplay, uiDensity);

    if (group.blockedCount) {
      const channelId = messages[0]?.channelId;
      const channelMessages = channelId
        ? app.channels.get(channelId)?.messages
        : undefined;

      return (
        <Box
          style={{
            flexDirection: "column-reverse",
            marginBottom: layoutStyles.groupGapNative,
          }}
        >
          <MessageBase header system>
            <MessageInfo>
              <ProhibitIcon
                size={20}
                color={String(theme.typography.colors.primary)}
              />
            </MessageInfo>
            <MessageContent>
              <BlockedMessagesNotice
                count={group.blockedCount}
                isExpanded={group.isBlockedExpanded}
                onToggle={() => channelMessages?.toggleBlocked(messages)}
              />
            </MessageContent>
          </MessageBase>
          {group.showDateSeparator ? (
            <MessageDateSeparator date={group.createdAt} />
          ) : null}
        </Box>
      );
    }

    return (
      <Box
        style={{
          flexDirection: "column-reverse",
          marginBottom: layoutStyles.groupGapNative,
        }}
      >
        {messages.map((message, index) => {
          const isGroupStart = index === messages.length - 1;

          if (message.type === MessageType.Default) {
            const showAvatar = shouldShowMessageAvatar(
              messageDisplay,
              isGroupStart,
            );

            return (
              <Message
                key={message.id}
                message={message}
                header={isGroupStart}
                showAvatar={showAvatar}
                compact={compact}
                highlighted={highlightedMessageId === message.id}
              />
            );
          }

          if (message.type === MessageType.Reply) {
            return (
              <Message
                key={message.id}
                message={message}
                header
                showAvatar={shouldShowMessageAvatar(messageDisplay, true)}
                compact={compact}
                highlighted={highlightedMessageId === message.id}
              />
            );
          }

          return <SystemMessage key={message.id} message={message} />;
        })}
        {group.showDateSeparator ? (
          <MessageDateSeparator date={group.createdAt} />
        ) : null}
      </Box>
    );
  },
);
