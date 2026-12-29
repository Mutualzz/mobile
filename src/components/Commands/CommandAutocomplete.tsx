import {
  AutocompletePanel,
  AutocompleteRow,
} from "@components/Markdown/MarkdownInput/AutocompletePanel";
import { UserAvatar } from "@components/User/UserAvatar";
import type { APIChannelCommands, APIUser } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, SectionList } from "react-native";
import { CommandCooldown } from "./CommandCooldown";
import { getName } from "./commandNames";
import { listPickable, matchesName, type PickedCommand } from "./pickedCommand";
import { useCommandCooldown } from "./useCommandCooldown";

const MAX_ROWS_PER_BOT = 100;
const RETRY_SCROLL_MS = 50;

interface Section {
  bot: APIUser;
  data: PickedCommand[];
}

interface Props {
  channel: Channel;
  search: string;
  channelCommands: APIChannelCommands;
  onPick: (picked: PickedCommand) => void;
  onClose: () => void;
}

const getBotName = (bot: APIUser) => bot.globalName ?? bot.username;

const CommandRow = observer(
  ({
    channel,
    picked,
    onPick,
  }: Pick<Props, "channel" | "onPick"> & { picked: PickedCommand }) => {
    const cooldownSeconds = useCommandCooldown(channel, picked.command);
    const requiredNames = picked.options
      .filter(({ required }) => required)
      .map(getName)
      .join("  ");

    return (
      <AutocompleteRow
        accessibilityLabel={`/${picked.label}, ${picked.description}`}
        onPress={() => onPick(picked)}
        start={
          <Box style={{ flexShrink: 1, minWidth: 0 }}>
            <Typography level="body-sm" weight={600} truncate="single">
              /{picked.label}
              {requiredNames !== "" && (
                <Typography level="body-xs" textColor="muted">
                  {`  ${requiredNames}`}
                </Typography>
              )}
            </Typography>
            <Typography level="body-xs" textColor="secondary" truncate="single">
              {picked.description}
            </Typography>
          </Box>
        }
        end={
          cooldownSeconds > 0 ? (
            <CommandCooldown seconds={cooldownSeconds} />
          ) : undefined
        }
      />
    );
  },
);

export const CommandAutocomplete = ({
  channel,
  search,
  channelCommands: { commands, bots },
  onPick,
  onClose,
}: Props) => {
  const { t } = useTranslation("chat");
  const listRef = useRef<SectionList<PickedCommand, Section>>(null);

  const sections = useMemo<Section[]>(() => {
    const query = search.toLowerCase();
    const getRank = (picked: PickedCommand) =>
      matchesName(picked, (name) => name.startsWith(query)) ? 0 : 1;

    return bots
      .map((bot) => ({
        bot,
        data: commands
          .filter((command) => command.applicationId === bot.id)
          .flatMap((command) => listPickable(command, bot))
          .filter((picked) =>
            matchesName(picked, (name) => name.includes(query)),
          )
          .sort((first, second) => getRank(first) - getRank(second))
          .slice(0, MAX_ROWS_PER_BOT),
      }))
      .filter(({ data }) => data.length > 0)
      .sort(
        (first, second) => getRank(first.data[0]) - getRank(second.data[0]),
      );
  }, [search, commands, bots]);

  if (sections.length === 0) return null;

  const scrollToBot = (sectionIndex: number) =>
    listRef.current?.scrollToLocation({
      sectionIndex,
      itemIndex: 0,
      animated: false,
    });

  return (
    <AutocompletePanel
      title={t("commands.title")}
      onClose={onClose}
      isScrollable={false}
    >
      {sections.length > 1 && (
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0 }}
        >
          <Box flexDirection="row" gap={2} pb={2}>
            {sections.map(({ bot }, index) => (
              <Pressable
                key={bot.id}
                accessibilityRole="button"
                accessibilityLabel={getBotName(bot)}
                hitSlop={4}
                onPress={() => scrollToBot(index)}
              >
                <UserAvatar user={bot} size={28} />
              </Pressable>
            ))}
          </Box>
        </ScrollView>
      )}
      <SectionList
        ref={listRef}
        sections={sections}
        keyExtractor={({ command, fullName }) => `${command.id}-${fullName}`}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        contentContainerStyle={{ gap: 2 }}
        stickySectionHeadersEnabled={false}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          const responder = listRef.current?.getScrollResponder();
          responder?.scrollTo({
            y: index * averageItemLength,
            animated: false,
          });
          setTimeout(() => {
            let rowsBefore = 0;
            const sectionIndex = sections.findIndex(({ data }) => {
              rowsBefore += data.length + 2;
              return rowsBefore > index;
            });
            if (sectionIndex >= 0) scrollToBot(sectionIndex);
          }, RETRY_SCROLL_MS);
        }}
        renderSectionHeader={({ section: { bot } }) => (
          <Box
            flexDirection="row"
            alignItems="center"
            gap={1.5}
            px={1.5}
            py={1}
          >
            <UserAvatar user={bot} size={18} />
            <Typography level="body-xs" weight={700} textColor="muted">
              {getBotName(bot)}
            </Typography>
          </Box>
        )}
        renderItem={({ item }) => (
          <CommandRow channel={channel} picked={item} onPick={onPick} />
        )}
      />
    </AutocompletePanel>
  );
};
