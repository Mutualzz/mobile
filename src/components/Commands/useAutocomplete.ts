import { useAppStore } from "@hooks/useStores";
import type {
  APIApplicationCommandOption,
  SentOptionValue,
} from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { isPickedFile, type OptionDrafts, readOption } from "./commandOptions";
import { toChoiceSuggestion } from "./optionSuggestions";
import type { PickedCommand } from "./pickedCommand";

const TYPING_PAUSE_MS = 300;
const CHOICES_CACHE_MS = 10_000;

interface Input {
  channel: Channel;
  picked: PickedCommand;
  option: APIApplicationCommandOption;
  text: string;
  drafts: OptionDrafts;
  isEnabled: boolean;
}

export const useAutocomplete = ({
  channel,
  picked: { command, subcommand, options },
  option,
  text,
  drafts,
  isEnabled,
}: Input) => {
  const app = useAppStore();
  const [askedText, setAskedText] = useState(text);
  const isTyping = askedText !== text;

  useEffect(() => {
    if (!isTyping) return;
    const timer = setTimeout(() => setAskedText(text), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [isTyping, text]);

  const otherOptions = options.flatMap((other) => {
    const { value } = readOption(other, drafts[other.name]);
    return other.name === option.name ||
      value === undefined ||
      [value].flat().some(isPickedFile)
      ? []
      : { name: other.name, value: value as SentOptionValue };
  });

  const { data, isFetching, isError } = useQuery({
    queryKey: [
      "command-choices",
      channel.id,
      command.id,
      subcommand,
      option.name,
      askedText,
      otherOptions,
    ],
    queryFn: () =>
      app.interactions.requestChoices(channel.id, {
        commandId: command.id,
        subcommand,
        options: otherOptions,
        focused: { name: option.name, value: askedText },
      }),
    enabled: isEnabled,
    placeholderData: (previous) => previous,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: CHOICES_CACHE_MS,
    gcTime: CHOICES_CACHE_MS,
  });

  return {
    suggestions: isEnabled ? (data ?? []).map(toChoiceSuggestion) : [],
    isLoading: isEnabled && (isTyping || isFetching),
    isError: isEnabled && isError,
  };
};
