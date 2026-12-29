import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import type {
  APIApplicationCommand,
  APIUser,
  ApplicationCommandType,
} from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CommandCooldown } from "./CommandCooldown";
import { getName } from "./commandNames";
import { useChannelCommands } from "./useChannelCommands";
import { useCommandCooldown } from "./useCommandCooldown";
import { useRunCommand } from "./useRunCommand";

interface BotCommand {
  command: APIApplicationCommand;
  bot: APIUser;
}

interface RowProps extends BotCommand {
  channel: Channel;
  targetId: string;
  start: ReactNode;
}

const BotCommandRow = observer(
  ({ channel, command, bot, targetId, start }: RowProps) => {
    const runCommand = useRunCommand();
    const cooldownSeconds = useCommandCooldown(channel, command);
    const label = getName(command);

    return (
      <SheetRow
        label={label}
        description={bot.globalName ?? bot.username}
        start={start}
        end={<CommandCooldown seconds={cooldownSeconds} />}
        disabled={cooldownSeconds > 0}
        onPress={() =>
          runCommand(channel, {
            command,
            bot,
            fullName: command.name,
            label,
            subcommand: [],
            options: [],
            targetId,
          })
        }
      />
    );
  },
);

interface PageProps {
  channel: Channel;
  items: BotCommand[];
  targetId: string;
}

const BotCommandsPage = ({ channel, items, targetId }: PageProps) => (
  <SheetPage>
    <SheetSection>
      {items.map(({ command, bot }) => (
        <BotCommandRow
          key={command.id}
          channel={channel}
          command={command}
          bot={bot}
          targetId={targetId}
          start={<UserAvatar user={bot} size={24} />}
        />
      ))}
    </SheetSection>
  </SheetPage>
);

interface Props {
  channel: Channel | null | undefined;
  type: ApplicationCommandType.User | ApplicationCommandType.Message;
  targetId: string;
}

export const BotCommandsSection = observer(
  ({ channel, type, targetId }: Props) => {
    const { t } = useTranslation("chat");
    const page = useSheetPage();
    const canUse = !!channel?.space?.members.me?.canUseBotCommands(channel);
    const { data } = useChannelCommands(channel ?? null, canUse);

    const items = (data?.commands ?? []).flatMap((command) => {
      const bot = data?.bots.find(({ id }) => id === command.applicationId);
      return bot && command.type === type ? [{ command, bot }] : [];
    });
    if (!channel || !canUse || items.length === 0) return null;

    return (
      <SheetSection>
        <SheetRow
          label={t("contextMenu.apps")}
          caret
          onPress={() =>
            page.push(
              <BotCommandsPage
                channel={channel}
                items={items}
                targetId={targetId}
              />,
              { key: `bot-commands-${targetId}`, title: t("contextMenu.apps") },
            )
          }
        />
      </SheetSection>
    );
  },
);
