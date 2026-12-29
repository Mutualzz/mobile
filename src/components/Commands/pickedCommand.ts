import {
  type APIApplicationCommand,
  type APIApplicationCommandOption,
  type APIUser,
  ApplicationCommandType,
  hasSubcommands,
} from "@mutualzz/types";
import { getDescription, getName } from "./commandNames";

export interface PickedCommand {
  command: APIApplicationCommand;
  subcommand: string[];
  fullName: string;
  label: string;
  description: string;
  options: APIApplicationCommandOption[];
  bot: APIUser;
}

export const matchesName = (
  { fullName, label }: PickedCommand,
  isMatch: (name: string) => boolean,
) => isMatch(label.toLowerCase()) || isMatch(fullName);

export const listPickable = (
  command: APIApplicationCommand,
  bot: APIUser,
): PickedCommand[] => {
  const list = (
    item: Pick<
      APIApplicationCommand,
      "description" | "descriptionLocalized" | "options"
    >,
    subcommand: string[],
    labels: string[],
  ): PickedCommand[] => {
    const { options } = item;
    return hasSubcommands(options)
      ? options.flatMap((option) =>
          list(
            option,
            [...subcommand, option.name],
            [...labels, getName(option)],
          ),
        )
      : [
          {
            command,
            subcommand,
            fullName: [command.name, ...subcommand].join(" "),
            label: labels.join(" "),
            description: getDescription(item) ?? "",
            options,
            bot,
          },
        ];
  };

  return command.type === ApplicationCommandType.Slash
    ? list(command, [], [getName(command)])
    : [];
};
