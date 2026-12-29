import {
  listChannels,
  listMembers,
  listRoles,
  matchesSearch,
  MAX_SUGGESTIONS,
  type OptionSuggestion,
  toMemberOption,
  toSearch,
  useLoadedMembers,
} from "@components/Commands/optionSuggestions";
import { type APIMenuSettings, ComponentType } from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import { ComponentEmoji } from "./ComponentEmoji";

type MaybeSpace = Space | null | undefined;

const listOptions = (
  menu: APIMenuSettings,
  space: MaybeSpace,
): OptionSuggestion[] => {
  if (menu.type === ComponentType.StringMenu)
    return menu.options.map(({ label, value, description, emoji }) => ({
      id: value,
      value,
      label,
      detail: description,
      icon: emoji && <ComponentEmoji emoji={emoji} />,
    }));
  if (!space) return [];

  switch (menu.type) {
    case ComponentType.UserMenu:
      return listMembers(space);
    case ComponentType.RoleMenu:
      return listRoles(space);
    case ComponentType.MentionableMenu:
      return [...listRoles(space), ...listMembers(space)];
    case ComponentType.ChannelMenu: {
      const { channelTypes } = menu;
      return listChannels(
        space,
        channelTypes && ((channel) => channelTypes.includes(channel.type)),
      );
    }
  }
};

const hasMembers = ({ type }: APIMenuSettings) =>
  type === ComponentType.UserMenu || type === ComponentType.MentionableMenu;

export const findMenuOptions = (
  menu: APIMenuSettings,
  space: MaybeSpace,
  ids: string[],
): OptionSuggestion[] => {
  if (ids.length === 0) return [];
  const listed =
    menu.type === ComponentType.UserMenu ? [] : listOptions(menu, space);

  return ids.flatMap((id) => {
    const option = listed.find((entry) => entry.id === id);
    if (option) return option;
    const member = hasMembers(menu) ? space?.members.get(id) : undefined;
    return member ? toMemberOption(member) : [];
  });
};

export const useMenuOptions = (
  menu: APIMenuSettings,
  text: string,
  space: MaybeSpace,
) => {
  const search = toSearch(text);
  useLoadedMembers(space, hasMembers(menu), search);

  return listOptions(menu, space)
    .filter((option) => matchesSearch(option, search))
    .slice(0, MAX_SUGGESTIONS);
};
