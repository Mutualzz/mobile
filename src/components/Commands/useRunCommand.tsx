import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { ApplicationCommandType } from "@mutualzz/types";
import type { CommandRun } from "@stores/Command.store";
import type { Channel } from "@stores/objects/Channel";
import { useTranslation } from "react-i18next";

export const useRunCommand = () => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("chat");

  return (channel: Channel, run: CommandRun) => {
    const start = () => {
      void page.closeAll();
      void app.commands.run(channel, run);
    };
    const { command, label, bot } = run;
    if (!command.confirm) {
      start();
      return;
    }

    page.push(
      <SheetConfirmPage
        description={t("commands.confirmDescription", {
          name: bot.globalName ?? bot.username,
        })}
        confirmLabel={t("components.confirm")}
        onConfirm={start}
      />,
      {
        key: "command-confirm",
        title: t("commands.confirmTitle", {
          command:
            command.type === ApplicationCommandType.Slash ? `/${label}` : label,
        }),
      },
    );
  };
};
