import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import type { APIApplicationCommandOption } from "@mutualzz/types";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  getMaxLength,
  type OptionDraft,
  type OptionDrafts,
} from "./commandOptions";
import type { PickedCommand } from "./pickedCommand";
import { useAutocomplete } from "./useAutocomplete";

interface Props {
  channel: Channel;
  picked: PickedCommand;
  option: APIApplicationCommandOption;
  label: string;
  drafts: OptionDrafts;
  onChange: (draft: OptionDraft) => void;
}

export const AutocompleteField = ({
  channel,
  picked,
  option,
  label,
  drafts,
  onChange,
}: Props) => {
  const { t } = useTranslation("chat");
  const [isFocused, setIsFocused] = useState(false);
  const draft = drafts[option.name];
  const suggestion = draft?.picked?.[0];
  const isSearching = isFocused && !suggestion;
  const { suggestions, isLoading, isError } = useAutocomplete({
    channel,
    picked,
    option,
    text: draft?.text ?? "",
    drafts,
    isEnabled: isSearching,
  });

  const describeState = () => {
    if (!isSearching) return null;
    if (isError && !isLoading)
      return t("commands.noResponse", {
        name: picked.bot.globalName ?? picked.bot.username,
      });
    if (suggestions.length > 0) return null;
    return isLoading ? t("loading") : t("components.empty");
  };
  const notice = describeState();

  return (
    <Box gap={1.5}>
      <InputDefault
        fullWidth
        autoCorrect={false}
        accessibilityLabel={label}
        maxLength={getMaxLength(option)}
        value={suggestion?.label ?? draft?.text ?? ""}
        onChangeText={(text) => onChange({ text })}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
      {notice && (
        <Typography
          level="body-sm"
          textColor="muted"
          accessibilityLiveRegion="polite"
        >
          {notice}
        </Typography>
      )}
      <SheetSection>
        {suggestions.map((entry) => (
          <SheetRow
            key={entry.id}
            label={entry.label}
            description={entry.detail}
            start={entry.icon}
            onPress={() => onChange({ picked: [entry] })}
          />
        ))}
      </SheetSection>
    </Box>
  );
};
