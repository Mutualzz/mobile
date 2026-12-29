import type { OptionSuggestion } from "@components/Commands/optionSuggestions";
import { type APIMenuSettings, ComponentType } from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { PickListPage } from "./PickListPage";
import { useMenuOptions } from "./useMenuOptions";

interface Props {
  menu: APIMenuSettings;
  space: Space | null | undefined;
  picked: OptionSuggestion[];
  canBeEmpty: boolean;
  onSubmit: (picked: OptionSuggestion[]) => void;
}

export const SelectMenuPage = observer(
  ({ menu, space, picked, canBeEmpty, onSubmit }: Props) => {
    const [text, setText] = useState("");
    const options = useMenuOptions(menu, text, space);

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
