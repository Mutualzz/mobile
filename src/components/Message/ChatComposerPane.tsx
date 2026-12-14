import { ChatFontScaleProvider } from "@components/Message/ChatFontScaleProvider";
import { ComposerFooter } from "@components/Message/ComposerFooter";
import { KeyboardComposer } from "@components/Keyboard/KeyboardComposer";
import { MessageInput } from "@components/Message/MessageInput";
import { MessageList } from "@components/Message/MessageList";
import type { Channel } from "@stores/objects/Channel";
import { Box, Typography } from "@mutualzz/ui-native";
import { threadLabelKey } from "@utils/threads";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  channel: Channel;
  composerActive: boolean;
}

const ThreadNotice = observer(({ channel }: { channel: Channel }) => {
  const { t } = useTranslation("chat");
  if (!channel.isThread || (!channel.threadArchived && !channel.threadLocked))
    return null;

  return (
    <Box px={2.5} pb={1}>
      <Typography level="body-xs" textColor="muted">
        {channel.threadLocked
          ? t(threadLabelKey(channel, "lockedNotice"))
          : t(threadLabelKey(channel, "archivedNotice"))}
      </Typography>
    </Box>
  );
});

const ChatFooter = observer(
  ({
    channel,
    composerActive,
  }: {
    channel: Channel;
    composerActive: boolean;
  }) => {
    const lockedOut =
      channel.isThread &&
      channel.threadLocked &&
      !channel.space?.members.me?.canManageThreads(channel);

    return (
      <ComposerFooter channelId={channel.id} showSlowmode>
        <ThreadNotice channel={channel} />
        {lockedOut ? null : (
          <MessageInput
            key={channel.id}
            channel={channel}
            active={composerActive}
          />
        )}
      </ComposerFooter>
    );
  },
);

export const ChatComposerPane = observer(
  ({ channel, composerActive }: Props) => (
    <ChatFontScaleProvider>
      <KeyboardComposer
        footer={
          <ChatFooter channel={channel} composerActive={composerActive} />
        }
      >
        <MessageList channel={channel} />
      </KeyboardComposer>
    </ChatFontScaleProvider>
  ),
);
