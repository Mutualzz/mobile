import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import {
  SettingsScroll,
  SettingsSection,
  SettingsTabs,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { Box, Checkbox, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChannelsAndRolesCustomize } from "./ChannelsAndRolesCustomize";
import { Pressable } from "react-native";

interface ChannelGroup {
  category: Channel | null;
  channels: Channel[];
}

const byPosition = (first: Channel, second: Channel) =>
  (first.position ?? 0) - (second.position ?? 0);

const groupChannels = (space: Space): ChannelGroup[] => {
  const me = space.members.me;
  if (!me) return [];

  const listed = space.channels.filter(
    (channel) =>
      !channel.isThread &&
      channel.type !== ChannelType.Category &&
      me.canViewChannel(channel),
  );
  const uncategorized = listed
    .filter((channel) => !channel.parentId)
    .sort(byPosition);
  const categories = space.channels
    .filter((channel) => channel.type === ChannelType.Category)
    .sort(byPosition);

  const groups: ChannelGroup[] = [];
  if (uncategorized.length > 0)
    groups.push({ category: null, channels: uncategorized });
  for (const category of categories) {
    const channels = listed
      .filter((channel) => channel.parentId === category.id)
      .sort(byPosition);
    if (channels.length === 0 && !me.canViewChannel(category)) continue;
    groups.push({ category, channels });
  }
  return groups;
};

const BrowseChannelRow = observer(
  ({
    space,
    channel,
    showAll,
  }: {
    space: Space;
    channel: Channel;
    showAll: boolean;
  }) => {
    const app = useAppStore();
    const { t } = useTranslation("space");
    const { navigate } = useAppNavigation();
    const followed =
      showAll || app.channelFollows.isFollowed(space.id, channel);

    const toggle = () =>
      app.channelFollows
        .setFollowed(space.id, channel, !followed)
        .catch(() => app.toasts.error(t("browseChannels.saveFailed")));

    const openChannel = () => {
      app.setChatPanel("spaces", "chat");
      app.channels.setActive(channel.id);
      app.channels.setMostRecentChannelForSpace(space.id, channel.id);
      navigate(`/spaces/channel/${channel.id}`);
    };

    return (
      <Box flexDirection="row" alignItems="center" gap={2}>
        <Pressable
          onPress={openChannel}
          accessibilityRole="button"
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Box flexDirection="row" alignItems="center" gap={2} flex={1}>
            <ChannelInlineIcon channel={channel} size={20} />
            <Box flex={1} minWidth={0}>
              <ChannelName
                name={channel.name}
                spaceId={space.id}
                level="body-md"
                textStyle={{ fontWeight: "700" }}
              />
              {channel.topic ? (
                <Box pointerEvents="none">
                  <MarkdownRenderer
                    role="channel"
                    level="body-sm"
                    textColor="muted"
                    value={channel.topic}
                    spaceId={space.id}
                  />
                </Box>
              ) : null}
            </Box>
          </Box>
        </Pressable>
        <Checkbox
          accessibilityLabel={t("browseChannels.follow")}
          checked={followed}
          disabled={showAll}
          onChange={toggle}
        />
      </Box>
    );
  },
);

const BrowseCategoryHeader = observer(
  ({
    space,
    group,
    showAll,
  }: {
    space: Space;
    group: ChannelGroup;
    showAll: boolean;
  }) => {
    const app = useAppStore();
    const { t } = useTranslation("space");
    const category = group.category;
    if (!category) return null;

    const followedChildren = group.channels.filter((channel) =>
      app.channelFollows.isFollowed(space.id, channel),
    ).length;
    const followed =
      showAll ||
      (group.channels.length > 0
        ? followedChildren === group.channels.length
        : app.channelFollows.isFollowed(space.id, category));
    const indeterminate = !showAll && followedChildren > 0 && !followed;

    const toggle = () =>
      app.channelFollows
        .setFollowed(space.id, category, !followed)
        .catch(() => app.toasts.error(t("browseChannels.saveFailed")));

    return (
      <Box flexDirection="row" alignItems="center" gap={2} px={1}>
        <Box flex={1} minWidth={0}>
          <ChannelName
            name={category.name}
            spaceId={space.id}
            level="label-sm"
            textColor="secondary"
            uppercase
          />
        </Box>
        <Checkbox
          size="sm"
          label={t("browseChannels.followCategory")}
          checked={followed}
          indeterminate={indeterminate}
          disabled={showAll}
          onChange={toggle}
        />
      </Box>
    );
  },
);

type ChannelsAndRolesTab = "customize" | "browse";

export const BrowseChannels = observer(({ space }: { space: Space }) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const showAll = !app.channelFollows.hidesUnfollowed(space.id);
  const groups = groupChannels(space);
  const { data: onboarding } = useSpaceOnboarding(space.id);
  const customizable = !!onboarding?.enabled && onboarding.prompts.length > 0;
  const [tab, setTab] = useState<ChannelsAndRolesTab>("customize");
  const currentTab = customizable ? tab : "browse";

  return (
    <Box flex={1} minWidth={0}>
      {customizable && (
        <SettingsTabs
          tabs={[
            { id: "customize", label: t("channelsRoles.customize") },
            { id: "browse", label: t("browseChannels.title") },
          ]}
          value={currentTab}
          onChange={(id) => setTab(id as ChannelsAndRolesTab)}
        />
      )}
      {currentTab === "customize" && onboarding ? (
        <SettingsScroll key="customize">
          <ChannelsAndRolesCustomize space={space} onboarding={onboarding} />
        </SettingsScroll>
      ) : (
        <SettingsScroll key="browse">
          <SettingsSection description={t("browseChannels.description")}>
            <SettingsToggleRow
              title={t("browseChannels.showAll")}
              description={t("browseChannels.showAllDescription")}
              checked={showAll}
              onChange={(value) =>
                app.channelFollows
                  .setShowAll(space.id, value)
                  .catch(() => app.toasts.error(t("browseChannels.saveFailed")))
              }
            />
          </SettingsSection>
          {groups.map((group) => (
            <Box key={group.category?.id ?? "uncategorized"} gap={2}>
              <BrowseCategoryHeader
                space={space}
                group={group}
                showAll={showAll}
              />
              {group.channels.length > 0 && (
                <SettingsSection>
                  {group.channels.map((channel) => (
                    <BrowseChannelRow
                      key={channel.id}
                      space={space}
                      channel={channel}
                      showAll={showAll}
                    />
                  ))}
                </SettingsSection>
              )}
            </Box>
          ))}
        </SettingsScroll>
      )}
    </Box>
  );
});
