import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import {
  AutocompletePanel,
  AutocompleteRow,
} from "@components/Markdown/MarkdownInput/AutocompletePanel";
import { Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const MAX_CHANNELS = 8;

const getMatchRank = (channel: Channel, search: string) => {
  const name = markdownToPlainText(channel.name).toLowerCase();
  if (name.startsWith(search)) return 0;
  return name.includes(search) ? 1 : 2;
};

interface Props {
  channel: Channel;
  search: string;
  onSelect: (channel: Channel) => void;
}

export const ChannelAutocomplete = observer(
  ({ channel, search, onSelect }: Props) => {
    const { t } = useTranslation("chat");
    const space = channel.space;
    const me = space?.members.me;
    const normalizedSearch = search.toLowerCase();

    const channels =
      space && me
        ? space.channels
            .filter(
              (candidate) =>
                candidate.canRedirect &&
                me.canViewChannel(candidate) &&
                getMatchRank(candidate, normalizedSearch) < 2,
            )
            .sort(
              (first, second) =>
                getMatchRank(first, normalizedSearch) -
                getMatchRank(second, normalizedSearch),
            )
            .slice(0, MAX_CHANNELS)
        : [];

    if (channels.length === 0) return null;

    return (
      <AutocompletePanel
        title={
          search.length === 0
            ? t("mentions.channels")
            : t("mentions.channelsMatching", { query: search })
        }
      >
        {channels.map((candidate) => (
          <AutocompleteRow
            key={candidate.id}
            accessibilityLabel={markdownToPlainText(candidate.name)}
            onPress={() => onSelect(candidate)}
            start={
              <>
                <ChannelIcon
                  type={candidate.type}
                  isForumPost={candidate.isForumPost}
                  size={18}
                />
                <ChannelName
                  name={candidate.name}
                  spaceId={candidate.spaceId}
                  level="body-sm"
                  textStyle={{ fontWeight: "600" }}
                />
              </>
            }
            end={
              candidate.parent?.name ? (
                <ChannelName
                  name={candidate.parent.name}
                  spaceId={candidate.spaceId}
                  level="body-xs"
                  textColor="secondary"
                />
              ) : undefined
            }
          />
        ))}
      </AutocompletePanel>
    );
  },
);
