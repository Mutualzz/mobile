import { Paper } from "@components/Paper";
import { Screen } from "@components/Screen/Screen";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { StaffHeader } from "@components/Staff/StaffHeader";
import {
  STAFF_QUEUE_COUNTS_KEY,
  type StaffQueue,
} from "@components/Staff/staffQueues";
import { SettingsIconTile } from "@components/UserSettings/SettingsIconTile";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import { useQuery } from "@tanstack/react-query";
import type { Href } from "expo-router";
import { observer } from "mobx-react-lite";
import {
  ClockCounterClockwiseIcon,
  CompassIcon,
  GavelIcon,
  HandshakeIcon,
  HeartbeatIcon,
  type Icon,
  LifebuoyIcon,
  LinkBreakIcon,
  MagnifyingGlassIcon,
  NewspaperIcon,
  ShieldCheckIcon,
  ShieldWarningIcon,
  WarningIcon,
} from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";

interface StaffNavItem {
  href: Href;
  labelKey:
    | "nav.lookup"
    | "nav.reports"
    | "nav.appeals"
    | "nav.support"
    | "nav.applications"
    | "nav.discovery"
    | "nav.childSafety"
    | "nav.safetyReview"
    | "nav.linkSignals"
    | "nav.activity"
    | "nav.changelogs"
    | "nav.status";
  icon: Icon;
  queue?: StaffQueue;
  developerOnly?: boolean;
}

interface StaffNavGroup {
  labelKey?: "nav.groups.queues" | "nav.groups.logs" | "nav.groups.tools";
  items: StaffNavItem[];
}

const navGroups: StaffNavGroup[] = [
  {
    items: [
      {
        href: "/staff/lookup",
        labelKey: "nav.lookup",
        icon: MagnifyingGlassIcon,
      },
    ],
  },
  {
    labelKey: "nav.groups.queues",
    items: [
      {
        href: "/staff/reports",
        labelKey: "nav.reports",
        icon: WarningIcon,
        queue: "reports",
      },
      {
        href: "/staff/child-safety",
        labelKey: "nav.childSafety",
        icon: ShieldWarningIcon,
        queue: "childSafety",
      },
      {
        href: "/staff/safety-review",
        labelKey: "nav.safetyReview",
        icon: ShieldCheckIcon,
        queue: "safetyReview",
      },
      {
        href: "/staff/link-signals" as Href,
        labelKey: "nav.linkSignals",
        icon: LinkBreakIcon,
        queue: "linkSignals",
      },
      {
        href: "/staff/appeals",
        labelKey: "nav.appeals",
        icon: GavelIcon,
        queue: "appeals",
      },
      {
        href: "/staff/support",
        labelKey: "nav.support",
        icon: LifebuoyIcon,
        queue: "support",
      },
      {
        href: "/staff/applications",
        labelKey: "nav.applications",
        icon: HandshakeIcon,
        queue: "applications",
      },
      {
        href: "/staff/discovery" as Href,
        labelKey: "nav.discovery",
        icon: CompassIcon,
        queue: "discovery",
      },
    ],
  },
  {
    labelKey: "nav.groups.logs",
    items: [
      {
        href: "/staff/activity",
        labelKey: "nav.activity",
        icon: ClockCounterClockwiseIcon,
      },
    ],
  },
  {
    labelKey: "nav.groups.tools",
    items: [
      {
        href: "/staff/changelogs",
        labelKey: "nav.changelogs",
        icon: NewspaperIcon,
        developerOnly: true,
      },
      {
        href: "/staff/status" as Href,
        labelKey: "nav.status",
        icon: HeartbeatIcon,
        developerOnly: true,
      },
    ],
  },
];

const formatCount = (count: number) => (count > 99 ? "99+" : String(count));

const CountBadge = ({ count }: { count: number }) => (
  <Paper variant="solid" color="danger" style={styles.badge} elevation={0}>
    <Typography level="body-xs" weight={700} textColor="inherit">
      {formatCount(count)}
    </Typography>
  </Paper>
);

export default observer(function StaffIndexScreen() {
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const isDeveloper = !!app.account?.isDeveloper;

  const { data: counts } = useQuery({
    queryKey: STAFF_QUEUE_COUNTS_KEY,
    queryFn: async () => {
      const ack = await app.gateway.getStaffQueueCounts();
      if (!ack.ok) throw new Error(ack.message);
      return ack.counts;
    },
    enabled: isStaff,
  });

  if (!isStaff) return null;

  return (
    <Screen style={styles.screen}>
      <StaffHeader title={t("title")} />
      <ScrollView contentContainerStyle={styles.content}>
        <SheetSections>
          {navGroups.map((group, groupIndex) => {
            const items = group.items.filter(
              (item) => !item.developerOnly || isDeveloper,
            );
            if (items.length === 0) return null;

            return (
              <SheetSection
                key={group.labelKey ?? groupIndex}
                label={group.labelKey ? t(group.labelKey) : undefined}
              >
                {items.map((item) => {
                  const label = t(item.labelKey);
                  const count = item.queue ? (counts?.[item.queue] ?? 0) : 0;
                  return (
                    <SheetRow
                      key={item.labelKey}
                      label={label}
                      accessibilityLabel={
                        count > 0 ? `${label} (${count})` : label
                      }
                      start={<SettingsIconTile Icon={item.icon} />}
                      end={count > 0 ? <CountBadge count={count} /> : undefined}
                      caret
                      onPress={() => navigate(item.href)}
                    />
                  );
                })}
              </SheetSection>
            );
          })}
        </SheetSections>
      </ScrollView>
    </Screen>
  );
});

const styles = StyleSheet.create({
  screen: {
    flexDirection: "column",
  },
  content: {
    padding: 16,
  },
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
});
