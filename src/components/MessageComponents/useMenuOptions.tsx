import {
  listChannels,
  listPeople,
  listRoles,
  matchesSearch,
  MAX_SUGGESTIONS,
  type OptionSuggestion,
  toMemberOption,
  toSearch,
  toUserOption,
  useLoadedMembers,
} from "@components/Commands/optionSuggestions";
import { type APIMenuSettings, ComponentType } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { ComponentEmoji } from "./ComponentEmoji";

type MaybeChannel = Channel | null | undefined;

const listOptions = (
  menu: APIMenuSettings,
  channel: MaybeChannel,
): OptionSuggestion[] => {
  if (menu.type === ComponentType.StringMenu)
    return menu.options.map(({ label, value, description, emoji }) => ({
      id: value,
      value,
      label,
      detail: description,
      icon: emoji && <ComponentEmoji emoji={emoji} />,
    }));
  if (!channel) return [];
  const { space } = channel;

  switch (menu.type) {
    case ComponentType.UserMenu:
      return listPeople(channel);
    case ComponentType.RoleMenu:
      return space ? listRoles(space) : [];
    case ComponentType.MentionableMenu:
      return [...(space ? listRoles(space) : []), ...listPeople(channel)];
    case ComponentType.ChannelMenu: {
      const { channelTypes } = menu;
      return space
        ? listChannels(
            space,
            channelTypes && (({ type }) => channelTypes.includes(type)),
          )
        : [];
    }
  }
};

const hasMembers = ({ type }: APIMenuSettings) =>
  type === ComponentType.UserMenu || type === ComponentType.MentionableMenu;

export const findMenuOptions = (
  menu: APIMenuSettings,
  channel: MaybeChannel,
  ids: string[],
): OptionSuggestion[] => {
  if (ids.length === 0) return [];
  const listed =
    menu.type === ComponentType.UserMenu ? [] : listOptions(menu, channel);

  return ids.flatMap((id) => {
    const option = listed.find((entry) => entry.id === id);
    if (option) return option;
    if (!hasMembers(menu)) return [];
    const member = channel?.space?.members.get(id);
    if (member) return toMemberOption(member);
    const person = channel?.dmRecipientsList.find((user) => user.id === id);
    return person ? toUserOption(person) : [];
  });
};

export const useMenuOptions = (
  menu: APIMenuSettings,
  text: string,
  channel: MaybeChannel,
) => {
  const search = toSearch(text);
  useLoadedMembers(channel?.space, hasMembers(menu), search);

  return listOptions(menu, channel)
    .filter((option) => matchesSearch(option, search))
    .slice(0, MAX_SUGGESTIONS);
};
