import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { UserAvatar } from "@components/User/UserAvatar";
import { useRemainingSeconds } from "@hooks/useRemainingSeconds";
import { useSheetPage } from "@hooks/useSheet";
import { formatSlowmodeCountdown } from "@mutualzz/client";
import type { APIApplicationCommandOption } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { type OptionDrafts, readOption } from "./commandOptions";
import { OptionField } from "./OptionField";
import type { PickedCommand } from "./pickedCommand";
import { useCommandCooldown } from "./useCommandCooldown";
import { useRunCommand } from "./useRunCommand";

const BOT_AVATAR_SIZE = 32;

interface Props {
  channel: Channel;
  picked: PickedCommand;
}

const CommandPage = observer(({ channel, picked }: Props) => {
  const { t } = useTranslation("chat");
  const runCommand = useRunCommand();
  const [drafts, setDrafts] = useState<OptionDrafts>({});
  const cooldownSeconds = useCommandCooldown(channel, picked.command);
  const hasSlowmode =
    channel.rateLimitPerUser > 0 &&
    !channel.space?.members.me?.canBypassSlowmode(channel);
  const slowmodeSeconds = useRemainingSeconds(
    hasSlowmode ? channel.slowmodeEndsAt : 0,
  );

  const results = picked.options.map((option) => ({
    option,
    ...readOption(option, drafts[option.name]),
  }));
  const isReady = results.every(({ problem }) => !problem);
  const optional = picked.options.filter(({ required }) => !required);

  const describeWait = () => {
    if (cooldownSeconds > 0)
      return t("commands.cooldown", {
        time: formatSlowmodeCountdown(cooldownSeconds),
      });
    return slowmodeSeconds > 0
      ? t("composer.slowmodeWait", {
          time: formatSlowmodeCountdown(slowmodeSeconds),
        })
      : null;
  };
  const waitText = describeWait();

  const renderField = (option: APIApplicationCommandOption) => (
    <OptionField
      key={option.name}
      channel={channel}
      picked={picked}
      option={option}
      drafts={drafts}
      onChange={(draft) =>
        setDrafts((current) => ({ ...current, [option.name]: draft }))
      }
    />
  );

  return (
    <SheetPage
      footer={
        <Box gap={2}>
          {waitText && (
            <Typography level="body-sm" textColor="muted">
              {waitText}
            </Typography>
          )}
          <SheetFooter
            label={t("commands.send")}
            disabled={!isReady || !!waitText}
            onPress={() =>
              runCommand(channel, {
                ...picked,
                options: results.flatMap(({ option, value }) =>
                  value === undefined ? [] : { name: option.name, value },
                ),
              })
            }
          />
        </Box>
      }
    >
      <Box gap={4}>
        {picked.description !== "" && (
          <Typography level="body-sm" textColor="muted">
            {picked.description}
          </Typography>
        )}
        {picked.options.filter(({ required }) => required).map(renderField)}
        {optional.length > 0 && (
          <Typography
            level="body-xs"
            weight={600}
            textColor="muted"
            accessibilityRole="header"
          >
            {t("commands.optional")}
          </Typography>
        )}
        {optional.map(renderField)}
      </Box>
    </SheetPage>
  );
});

export const useOpenCommand = () => {
  const { stack } = useSheetPage();

  return useCallback(
    (channel: Channel, picked: PickedCommand) => {
      const { command, bot, fullName, label } = picked;
      stack(<CommandPage channel={channel} picked={picked} />, {
        key: `command-${command.id}-${fullName}`,
        header: "entity",
        entity: {
          avatar: <UserAvatar user={bot} size={BOT_AVATAR_SIZE} />,
          name: `/${label}`,
          detail: bot.globalName ?? bot.username,
        },
      });
    },
    [stack],
  );
};
