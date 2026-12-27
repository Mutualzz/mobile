import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import {
  everyoneCanView,
  groupOnboardingChannels,
} from "@components/SpaceOnboarding/spaceOnboarding.utils";
import {
  SettingsCard,
  SettingsSection,
} from "@components/UserSettings/SettingsField";
import { Box, Checkbox, Divider, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

const toggleId = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((current) => current !== id) : [...ids, id];

interface DefaultChannelRowProps {
  space: Space;
  channel: Channel;
  checked: boolean;
  disabledReason: string | null;
  onToggle: () => void;
}

const DefaultChannelRow = observer(
  ({
    space,
    channel,
    checked,
    disabledReason,
    onToggle,
  }: DefaultChannelRowProps) => {
    const blocked = !!disabledReason && !checked;
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled: blocked }}
        accessibilityHint={disabledReason ?? undefined}
        disabled={blocked}
        onPress={onToggle}
        style={{ opacity: blocked ? 0.5 : 1 }}
      >
        <Box flexDirection="row" alignItems="center" gap={2}>
          <ChannelInlineIcon channel={channel} size={20} />
          <Box style={{ flex: 1, minWidth: 0 }}>
            <ChannelName
              name={channel.name}
              spaceId={space.id}
              level="body-md"
              textStyle={{ fontWeight: "700" }}
            />
            {disabledReason ? (
              <Typography level="body-sm" textColor="muted" numberOfLines={1}>
                {disabledReason}
              </Typography>
            ) : channel.topic ? (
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
          <Box pointerEvents="none">
            <Checkbox checked={checked} disabled={blocked} />
          </Box>
        </Box>
      </Pressable>
    );
  },
);

interface GroupHeaderProps {
  label: ReactNode;
  accessibilityLabel: string;
  eligibleIds: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

const GroupHeader = ({
  label,
  accessibilityLabel,
  eligibleIds,
  selected,
  onChange,
}: GroupHeaderProps) => {
  const pickedCount = eligibleIds.filter((id) => selected.includes(id)).length;
  const allPicked =
    eligibleIds.length > 0 && pickedCount === eligibleIds.length;
  return (
    <Box flexDirection="row" alignItems="center" gap={2} px={2}>
      <Box style={{ flex: 1, minWidth: 0 }}>{label}</Box>
      {eligibleIds.length > 0 && (
        <Checkbox
          checked={allPicked}
          indeterminate={pickedCount > 0 && !allPicked}
          accessibilityLabel={accessibilityLabel}
          onChange={() =>
            onChange(
              allPicked
                ? selected.filter((id) => !eligibleIds.includes(id))
                : [...new Set([...selected, ...eligibleIds])],
            )
          }
        />
      )}
    </Box>
  );
};

interface DefaultChannelsProps {
  space: Space;
  selected: string[];
  onChange: (selected: string[]) => void;
}

export const OnboardingDefaultChannels = observer(
  ({ space, selected, onChange }: DefaultChannelsProps) => {
    const { t } = useTranslation("space");
    const groups = groupOnboardingChannels(space);

    if (groups.length === 0)
      return (
        <Typography level="body-sm" textColor="muted">
          {t("onboarding.settings.noChannels")}
        </Typography>
      );

    return (
      <Box gap={3}>
        {groups.map((group) => {
          const groupName = group.category
            ? (group.category.name ?? "")
            : t("onboarding.settings.uncategorized");
          return (
            <Box key={group.category?.id ?? "uncategorized"} gap={1.5}>
              <GroupHeader
                label={
                  group.category ? (
                    <ChannelName
                      name={group.category.name}
                      spaceId={space.id}
                      level="body-sm"
                      textColor="secondary"
                      textStyle={{ fontWeight: "600" }}
                    />
                  ) : (
                    <Typography
                      level="body-sm"
                      weight={600}
                      textColor="secondary"
                    >
                      {groupName}
                    </Typography>
                  )
                }
                accessibilityLabel={groupName}
                eligibleIds={group.channels
                  .filter((channel) => everyoneCanView(space, channel))
                  .map((channel) => channel.id)}
                selected={selected}
                onChange={onChange}
              />
              <SettingsSection>
                {group.channels.map((channel) => (
                  <DefaultChannelRow
                    key={channel.id}
                    space={space}
                    channel={channel}
                    checked={selected.includes(channel.id)}
                    disabledReason={
                      everyoneCanView(space, channel)
                        ? null
                        : t("onboarding.settings.notVisibleToEveryone")
                    }
                    onToggle={() => onChange(toggleId(selected, channel.id))}
                  />
                ))}
              </SettingsSection>
            </Box>
          );
        })}
      </Box>
    );
  },
);

interface ChannelSummaryProps {
  space: Space;
  selected: string[];
  sendable: number;
}

export const OnboardingChannelSummary = observer(
  ({ space, selected, sendable }: ChannelSummaryProps) => {
    const { t } = useTranslation("space");
    const groups = groupOnboardingChannels(space)
      .map((group) => ({
        ...group,
        channels: group.channels.filter((channel) =>
          selected.includes(channel.id),
        ),
      }))
      .filter((group) => group.channels.length > 0);
    const total = groups.reduce((sum, group) => sum + group.channels.length, 0);

    return (
      <SettingsCard>
        <Box flexDirection="row" gap={1.5}>
          <Typography
            level="body-xs"
            weight={700}
            color="primary"
            variant="plain"
          >
            {t("onboarding.settings.summaryChattable", { number: sendable })}
          </Typography>
          <Typography level="body-xs" weight={700}>
            {t("onboarding.settings.summaryTotal", { number: total })}
          </Typography>
        </Box>
        <Typography level="body-xs" textColor="muted">
          {t("onboarding.settings.summaryHint")}
        </Typography>
        <Divider lineColor="muted" style={{ opacity: 0.25 }} />
        {groups.length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("onboarding.settings.summaryEmpty")}
          </Typography>
        ) : (
          <Box gap={1.5}>
            {groups.map((group) => (
              <Box key={group.category?.id ?? "uncategorized"} gap={0.5}>
                {group.category && (
                  <ChannelName
                    name={group.category.name}
                    spaceId={space.id}
                    level="body-xs"
                    textColor="secondary"
                    textStyle={{ fontWeight: "700" }}
                  />
                )}
                {group.channels.map((channel) => (
                  <Box
                    key={channel.id}
                    flexDirection="row"
                    alignItems="center"
                    gap={1}
                    style={{ minWidth: 0 }}
                  >
                    <Box style={{ opacity: 0.7 }}>
                      <ChannelInlineIcon channel={channel} size={16} />
                    </Box>
                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <ChannelName
                        name={channel.name}
                        spaceId={space.id}
                        level="body-sm"
                        textStyle={{ fontWeight: "600" }}
                      />
                    </Box>
                  </Box>
                ))}
              </Box>
            ))}
          </Box>
        )}
      </SettingsCard>
    );
  },
);
