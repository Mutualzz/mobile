import type { OptionSuggestion } from "@components/Commands/optionSuggestions";
import { type APIMenuSettings, ComponentType } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { PickListPage } from "./PickListPage";
import { useMenuOptions } from "./useMenuOptions";

interface Props {
  menu: APIMenuSettings;
  channel: Channel | null | undefined;
  picked: OptionSuggestion[];
  canBeEmpty: boolean;
  onSubmit: (picked: OptionSuggestion[]) => void;
}

export const SelectMenuPage = observer(
  ({ menu, channel, picked, canBeEmpty, onSubmit }: Props) => {
    const [text, setText] = useState("");
    const options = useMenuOptions(menu, text, channel);

    return (
      <PickListPage
        options={options}
        search={text}
        onSearch={menu.type === ComponentType.StringMenu ? undefined : setText}
        minValues={menu.minValues}
        maxValues={menu.maxValues}
        canBeEmpty={canBeEmpty}
        picked={picked}
        onSubmit={onSubmit}
      />
    );
  },
);
