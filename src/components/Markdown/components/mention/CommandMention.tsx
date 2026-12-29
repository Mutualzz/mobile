import { useOpenCommand } from "@components/Commands/CommandPage";
import {
  listPickable,
  type PickedCommand,
} from "@components/Commands/pickedCommand";
import { useChannelCommands } from "@components/Commands/useChannelCommands";
import { useMarkdownChannelId } from "@components/Markdown/MarkdownRenderer/MarkdownChannel.context";
import { useAppStore } from "@hooks/useStores";
import type { APIChannelCommands, Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { LinkPill } from "./LinkPill";

interface Props {
  name: string;
  commandId: Snowflake;
}

const findCommand = (
  { commands, bots }: APIChannelCommands,
  commandId: Snowflake,
  name: string,
): PickedCommand | undefined => {
  const command = commands.find(({ id }) => id === commandId);
  const bot = bots.find(({ id }) => id === command?.applicationId);
  if (!command || !bot) return undefined;

  const subcommand = name.split(" ").slice(1).join(" ");
  return listPickable(command, bot).find(
    (picked) => picked.subcommand.join(" ") === subcommand,
  );
};

export const CommandMention = observer(({ name, commandId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const openCommand = useOpenCommand();
  const channelId = useMarkdownChannelId();
  const channel = channelId ? app.channels.get(channelId) : undefined;

  const canUse = !!channel?.space?.members.me?.canUseBotCommands(channel);
  const { data } = useChannelCommands(channel ?? null, canUse);
  const picked =
    canUse && data ? findCommand(data, commandId, name) : undefined;
  const isUnavailable = !!channel && !picked && (!canUse || !!data);
  const label = `/${picked?.label ?? name}`;

  const chooseAction = () => {
    if (channel && picked) return () => openCommand(channel, picked);
    if (isUnavailable) return () => app.toasts.info(t("commands.unavailable"));
    return undefined;
  };

  return (
    <LinkPill accessibilityLabel={label} onOpen={chooseAction()}>
      <Typography
        level="body-sm"
        textColor={isUnavailable ? "secondary" : "primary"}
      >
        {label}
      </Typography>
    </LinkPill>
  );
});
