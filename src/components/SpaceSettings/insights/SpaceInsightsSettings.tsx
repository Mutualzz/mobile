import { ChannelName } from "@components/Channel/ChannelName";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import {
  SettingsCard,
  SettingsScroll,
  SettingsSelectRow,
  SettingsTabs,
} from "@components/UserSettings/SettingsField";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceInsights,
  SPACE_INSIGHTS_RANGES,
  type SpaceInsightsRange,
} from "@mutualzz/types";
import {
  Box,
  Chart,
  CircularProgress,
  LinearProgress,
  Paper,
  Typography,
} from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  formatInsightsDate,
  formatInsightsDay,
  formatInsightsTick,
  INSIGHTS_STALE_MS,
  insightsQueryKey,
  JOIN_SOURCE_KEYS,
  numberFormatter,
  percentFormatter,
  share,
} from "./insights.utils";

interface Props {
  space: Space;
}

const INSIGHTS_TABS = [
  "overview",
  "growth",
  "engagement",
  "voice",
  "retention",
  "onboarding",
] as const;

type InsightsTab = (typeof INSIGHTS_TABS)[number];

interface StatTileProps {
  label: string;
  value: string;
  detail?: string;
}

const StatTile = ({ label, value, detail }: StatTileProps) => (
  <Paper
    variant="outlined"
    borderRadius={12}
    p={2.5}
    gap={0.5}
    flexGrow={1}
    style={{ flexBasis: 140 }}
  >
    <Typography level="body-sm" textColor="muted">
      {label}
    </Typography>
    <Typography level="h5" weight="bold">
      {value}
    </Typography>
    {detail ? (
      <Typography level="body-xs" textColor="muted">
        {detail}
      </Typography>
    ) : null}
  </Paper>
);

const StatRow = ({ children }: { children: ReactNode }) => (
  <Box flexDirection="row" flexWrap="wrap" gap={2}>
    {children}
  </Box>
);

const ShareRow = ({
  label,
  value,
  fraction,
}: {
  label: string;
  value: string;
  fraction: number | null;
}) => (
  <Box gap={0.75}>
    <Box flexDirection="row" alignItems="center" gap={1.5}>
      <Typography level="body-sm" style={{ flex: 1 }} truncate="single">
        {label}
      </Typography>
      <Typography level="body-sm" weight="bold">
        {value}
      </Typography>
    </Box>
    <LinearProgress
      determinate
      value={(fraction ?? 0) * 100}
      length="100%"
      thickness={6}
      color="primary"
    />
  </Box>
);

const BlockTitle = ({ children }: { children: string }) => (
  <Typography level="body-sm" weight="bold" textColor="secondary">
    {children}
  </Typography>
);

const ChartBlock = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <Box gap={1}>
    <BlockTitle>{title}</BlockTitle>
    {children}
  </Box>
);

const Muted = ({ children }: { children: string }) => (
  <Typography level="body-sm" textColor="muted">
    {children}
  </Typography>
);

export const SpaceInsightsSettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const { t, i18n } = useTranslation("space");
  const openOptions = useSettingsOptionSheet();
  const [range, setRange] = useState<SpaceInsightsRange>(30);
  const [tab, setTab] = useState<InsightsTab>("overview");
  const numbers = numberFormatter(i18n.language);
  const percents = percentFormatter(i18n.language);
  const formatNumber = (value: number) => numbers.format(value);
  const formatShare = (part: number, whole: number) => {
    const fraction = share(part, whole);
    return fraction === null ? "—" : percents.format(fraction);
  };

  const {
    data: insights,
    isLoading,
    isError,
  } = useQuery({
    queryKey: insightsQueryKey(space.id, range),
    queryFn: () =>
      app.rest.get<APISpaceInsights>(`/spaces/${space.id}/insights`, {
        range: String(range),
      }),
    staleTime: INSIGHTS_STALE_MS,
  });
  const { data: onboarding } = useSpaceOnboarding(space.id);
  const prompts = onboarding?.prompts ?? [];
  const tabs = INSIGHTS_TABS.filter(
    (tabId) => tabId !== "onboarding" || prompts.length > 0,
  ).map((tabId) => ({ id: tabId, label: t(`insights.tabs.${tabId}`) }));
  const visibleTab = tabs.some((entry) => entry.id === tab) ? tab : "overview";

  const trackingNote =
    insights?.trackingSince && insights.trackingSince > insights.from
      ? t("insights.trackingSince", {
          date: formatInsightsDate(insights.trackingSince),
        })
      : insights && !insights.trackingSince
        ? t("insights.trackingSoon")
        : null;

  const rangePicker = (
    <Box gap={1}>
      <SettingsSelectRow
        title={t("insights.range")}
        value={t("insights.lastDays", { count: range })}
        onPress={() =>
          openOptions({
            key: `space-insights-range-${space.id}`,
            title: t("insights.range"),
            options: SPACE_INSIGHTS_RANGES.map((days) => ({
              value: String(days),
              label: t("insights.lastDays", { count: days }),
            })),
            selected: String(range),
            onSelect: (value) => setRange(Number(value) as SpaceInsightsRange),
          })
        }
      />
      {trackingNote ? <Muted>{trackingNote}</Muted> : null}
    </Box>
  );

  const renderContent = () => {
    if (isLoading)
      return (
        <Box alignItems="center" justifyContent="center" p={6}>
          <CircularProgress />
        </Box>
      );

    if (isError || !insights)
      return (
        <Typography level="body-sm" color="danger" variant="plain">
          {t("insights.loadError")}
        </Typography>
      );

    const { summary, days, activation } = insights;
    const chartProps = {
      labels: days.map((day) => day.day),
      formatValue: formatNumber,
      formatLabel: formatInsightsDay,
      formatTick: formatInsightsTick,
    };
    const firstMembers = days[0]?.members ?? 0;
    const memberChange = summary.members - firstMembers;
    const departures = summary.leaves + summary.kicks + summary.bans;
    const totalSourceJoins = insights.joinSources.reduce(
      (total, entry) => total + entry.joins,
      0,
    );
    const channelsById = new Map(
      space.channels.map((channel) => [channel.id, channel]),
    );
    const onboardingCounts = new Map(
      insights.onboarding.options.map((option) => [
        option.optionId,
        option.members,
      ]),
    );

    const membersChart = (
      <ChartBlock title={t("insights.growth.members")}>
        <Chart
          {...chartProps}
          ariaLabel={t("insights.growth.members")}
          series={[
            {
              id: "members",
              label: t("insights.stats.members"),
              values: days.map((day) => day.members),
            },
          ]}
        />
      </ChartBlock>
    );

    const messagesChart = (
      <ChartBlock title={t("insights.stats.messages")}>
        <Chart
          {...chartProps}
          type="bar"
          ariaLabel={t("insights.stats.messages")}
          series={[
            {
              id: "messages",
              label: t("insights.stats.messages"),
              values: days.map((day) => day.messages),
            },
          ]}
        />
      </ChartBlock>
    );

    const sections: Record<InsightsTab, ReactNode> = {
      overview: (
        <>
          <StatRow>
            <StatTile
              label={t("insights.stats.members")}
              value={formatNumber(summary.members)}
              detail={t("insights.stats.memberChange", {
                change: `${memberChange >= 0 ? "+" : ""}${formatNumber(memberChange)}`,
              })}
            />
            <StatTile
              label={t("insights.stats.communicators")}
              value={formatNumber(summary.communicators)}
              detail={
                summary.visitors >= summary.communicators &&
                summary.visitors > 0
                  ? t("insights.stats.ofVisitors", {
                      share: formatShare(
                        summary.communicators,
                        summary.visitors,
                      ),
                    })
                  : undefined
              }
            />
            <StatTile
              label={t("insights.stats.visitors")}
              value={formatNumber(summary.visitors)}
            />
            <StatTile
              label={t("insights.stats.messages")}
              value={formatNumber(summary.messages)}
            />
          </StatRow>
          <SettingsCard gap={16}>
            {membersChart}
            {messagesChart}
          </SettingsCard>
        </>
      ),
      growth: (
        <SettingsCard
          gap={16}
          title={t("insights.growth.title")}
          description={t("insights.growth.description")}
        >
          {membersChart}
          <ChartBlock title={t("insights.growth.joinsAndLeaves")}>
            <Chart
              {...chartProps}
              type="bar"
              ariaLabel={t("insights.growth.joinsAndLeaves")}
              series={[
                {
                  id: "joins",
                  label: t("insights.growth.joins"),
                  values: days.map((day) => day.joins),
                },
                {
                  id: "leaves",
                  label: t("insights.growth.leaves"),
                  values: days.map((day) => day.leaves + day.kicks + day.bans),
                },
              ]}
            />
            <Typography level="body-xs" textColor="muted">
              {t("insights.growth.totals", {
                joins: formatNumber(summary.joins),
                leaves: formatNumber(departures),
                kicks: formatNumber(summary.kicks),
                bans: formatNumber(summary.bans),
              })}
            </Typography>
          </ChartBlock>
          <Box gap={1.5}>
            <BlockTitle>{t("insights.growth.sources")}</BlockTitle>
            {insights.joinSources.length === 0 ? (
              <Muted>{t("insights.growth.noJoins")}</Muted>
            ) : (
              insights.joinSources.map((entry) => (
                <ShareRow
                  key={entry.source}
                  label={t(
                    `insights.growth.sourceNames.${JOIN_SOURCE_KEYS[entry.source]}`,
                  )}
                  value={formatNumber(entry.joins)}
                  fraction={share(entry.joins, totalSourceJoins)}
                />
              ))
            )}
          </Box>
          <Box gap={1.5}>
            <BlockTitle>{t("insights.growth.topInvites")}</BlockTitle>
            {insights.topInvites.length === 0 ? (
              <Muted>{t("insights.growth.noInvites")}</Muted>
            ) : (
              insights.topInvites.map((invite) => (
                <Box
                  key={invite.code}
                  flexDirection="row"
                  alignItems="center"
                  gap={1.5}
                >
                  <Typography
                    level="body-sm"
                    style={{ flex: 1, fontFamily: "monospace" }}
                    truncate="single"
                  >
                    {invite.code}
                  </Typography>
                  <Typography level="body-sm" weight="bold">
                    {formatNumber(invite.joins)}
                  </Typography>
                </Box>
              ))
            )}
          </Box>
        </SettingsCard>
      ),
      engagement: (
        <SettingsCard
          gap={16}
          title={t("insights.engagement.title")}
          description={t("insights.engagement.description")}
        >
          <ChartBlock title={t("insights.engagement.people")}>
            <Chart
              {...chartProps}
              ariaLabel={t("insights.engagement.people")}
              series={[
                {
                  id: "visitors",
                  label: t("insights.stats.visitors"),
                  values: days.map((day) => day.visitors),
                  color: "neutral",
                },
                {
                  id: "communicators",
                  label: t("insights.stats.communicators"),
                  values: days.map((day) => day.communicators),
                  color: "primary",
                },
              ]}
            />
          </ChartBlock>
          {messagesChart}
          <Box gap={1.5}>
            <BlockTitle>{t("insights.engagement.topChannels")}</BlockTitle>
            {insights.topChannels.length === 0 ? (
              <Muted>{t("insights.engagement.noChannels")}</Muted>
            ) : (
              insights.topChannels.map((entry) => {
                const channel = channelsById.get(entry.channelId);
                return (
                  <Box key={entry.channelId} gap={0.75}>
                    {channel ? (
                      <ChannelName
                        hash
                        name={channel.name}
                        spaceId={space.id}
                        level="body-sm"
                      />
                    ) : (
                      <Muted>{t("insights.engagement.deletedChannel")}</Muted>
                    )}
                    <Box flexDirection="row" gap={3}>
                      {[
                        [t("insights.stats.messages"), entry.messages],
                        [t("insights.engagement.talkers"), entry.talkers],
                        [t("insights.voice.minutes"), entry.voiceMinutes],
                      ].map(([label, value]) => (
                        <Box key={String(label)} flex={1} minWidth={0}>
                          <Typography
                            level="body-xs"
                            textColor="muted"
                            truncate="single"
                          >
                            {String(label)}
                          </Typography>
                          <Typography level="body-sm" weight="bold">
                            {formatNumber(Number(value))}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                );
              })
            )}
          </Box>
        </SettingsCard>
      ),
      voice: (
        <SettingsCard
          gap={16}
          title={t("insights.voice.title")}
          description={t("insights.voice.description")}
        >
          <StatRow>
            <StatTile
              label={t("insights.voice.minutes")}
              value={formatNumber(summary.voiceMinutes)}
            />
            <StatTile
              label={t("insights.voice.members")}
              value={formatNumber(summary.voiceMembers)}
            />
          </StatRow>
          <ChartBlock title={t("insights.voice.minutes")}>
            <Chart
              {...chartProps}
              type="bar"
              ariaLabel={t("insights.voice.minutes")}
              series={[
                {
                  id: "voiceMinutes",
                  label: t("insights.voice.minutes"),
                  values: days.map((day) => day.voiceMinutes),
                },
              ]}
            />
          </ChartBlock>
        </SettingsCard>
      ),
      retention: (
        <SettingsCard
          gap={16}
          title={t("insights.activation.title")}
          description={t("insights.activation.description")}
        >
          <StatRow>
            <StatTile
              label={t("insights.activation.newMembers")}
              value={formatNumber(activation.newMembers)}
            />
            <StatTile
              label={t("insights.activation.activated")}
              value={formatShare(activation.activated, activation.newMembers)}
              detail={t("insights.activation.activatedDetail")}
            />
            <StatTile
              label={t("insights.activation.firstWeek")}
              value={formatShare(
                activation.firstWeekRetained,
                activation.firstWeekEligible,
              )}
              detail={t("insights.activation.retentionDetail", {
                retained: formatNumber(activation.firstWeekRetained),
                eligible: formatNumber(activation.firstWeekEligible),
              })}
            />
            <StatTile
              label={t("insights.activation.firstMonth")}
              value={formatShare(
                activation.firstMonthRetained,
                activation.firstMonthEligible,
              )}
              detail={t("insights.activation.retentionDetail", {
                retained: formatNumber(activation.firstMonthRetained),
                eligible: formatNumber(activation.firstMonthEligible),
              })}
            />
          </StatRow>
        </SettingsCard>
      ),
      onboarding: (
        <SettingsCard
          gap={16}
          title={t("insights.onboarding.title")}
          description={t("insights.onboarding.description", {
            respondents: formatNumber(insights.onboarding.respondents),
          })}
        >
          {prompts.map((prompt) => (
            <Box key={prompt.id} gap={1.5}>
              <BlockTitle>{prompt.title}</BlockTitle>
              {prompt.options.map((option) => {
                const members = onboardingCounts.get(option.id) ?? 0;
                return (
                  <ShareRow
                    key={option.id}
                    label={option.title}
                    value={formatNumber(members)}
                    fraction={share(members, insights.onboarding.respondents)}
                  />
                );
              })}
            </Box>
          ))}
        </SettingsCard>
      ),
    };

    return sections[visibleTab];
  };

  return (
    <>
      <SettingsTabs
        tabs={tabs}
        value={visibleTab}
        onChange={(id) => setTab(id as InsightsTab)}
      />
      <SettingsScroll>
        {rangePicker}
        {renderContent()}
      </SettingsScroll>
    </>
  );
});
