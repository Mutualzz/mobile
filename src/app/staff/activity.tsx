import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { Button } from "@components/Button";
import { Screen } from "@components/Screen/Screen";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { describeStaffAction } from "@components/Staff/staffActionLabels";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffAction } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { ClockCounterClockwiseIcon } from "phosphor-react-native";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";
import dayjs from "dayjs";
import type { TFunction } from "i18next";

const ANY = "any";

const categories = [
  { value: "users", labelKey: "nav.users" },
  { value: "spaces", labelKey: "nav.spaces" },
  { value: "content", labelKey: "activity.contentCategory" },
  { value: "reports", labelKey: "nav.reports" },
  { value: "changelogs", labelKey: "nav.changelogs" },
] as const;

const getActionSpaceId = (entry: APIStaffAction) =>
  entry.action === "space.delete" ? null : entry.spaceId;

const FilterRow = ({
  options,
  current,
  onChange,
}: {
  options: { value: string; label: string }[];
  current: string;
  onChange: (value: string) => void;
}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={{ gap: 8 }}
  >
    {options.map((option) => (
      <Button
        key={option.value}
        size="sm"
        variant={current === option.value ? "solid" : "soft"}
        color={current === option.value ? "primary" : "neutral"}
        accessibilityState={{ selected: current === option.value }}
        onPress={() => onChange(option.value)}
      >
        {option.label}
      </Button>
    ))}
  </ScrollView>
);

const formatStaffActionTarget = (
  entry: APIStaffAction,
  t: TFunction<"staff">,
) => {
  if (entry.target) {
    return entry.target.globalName || entry.target.username;
  }

  if (entry.action === "user.hard_delete" && entry.reason) {
    const match = entry.reason.match(/^@([^\s(]+)/);
    if (match) return t("activity.removedUserNamed", { name: match[1] });
  }

  return t("activity.removedUser");
};

const describeGlobalAction = (entry: APIStaffAction, t: TFunction<"staff">) => {
  const actor = entry.actor.globalName || entry.actor.username;
  const target = formatStaffActionTarget(entry, t);

  const globalKeys: Record<string, string> = {
    "user.disable": "auditActions.global.disabled",
    "user.enable": "auditActions.global.enabled",
    "user.delete": "auditActions.global.softDeleted",
    "user.hard_delete": "auditActions.global.hardDeleted",
    "user.force_logout": "auditActions.global.forcedLogout",
    "user.session_revoke": "auditActions.global.revokedSession",
    "user.profile_update": "auditActions.global.updatedProfile",
    "user.warn": "auditActions.global.warned",
    "user.restrict": "auditActions.global.restricted",
    "user.restrict_lift": "auditActions.global.liftedRestriction",
    "space.lockdown_lift": "auditActions.global.liftedSpaceLockdown",
    "space.vanity_update": "auditActions.global.changedSpaceVanity",
    "space.application_reject": "auditActions.global.rejectedApplication",
    "child_safety.purge": "auditActions.global.purgedQuarantine",
    "child_safety.legal_hold": "auditActions.global.placedLegalHold",
    "child_safety.legal_hold_clear": "auditActions.global.clearedLegalHold",
    "child_safety.retry": "auditActions.global.retriedReport",
    "child_safety.link_signal_review": "auditActions.global.reviewedLinkSignal",
  };

  if (globalKeys[entry.action]) {
    return t(globalKeys[entry.action], { actor, target });
  }

  const flagMatch = entry.action.match(/^user\.flag\.(.+)\.(grant|revoke)$/);
  if (flagMatch) {
    const [, flag, verb] = flagMatch;
    return verb === "grant"
      ? t("auditActions.global.grantedFlag", { actor, flag, target })
      : t("auditActions.global.revokedFlag", { actor, flag, target });
  }

  const spaceFlagMatch = entry.action.match(
    /^space\.flag\.(.+)\.(grant|revoke)$/,
  );
  if (spaceFlagMatch) {
    const [, flag, verb] = spaceFlagMatch;
    return verb === "grant"
      ? t("auditActions.global.grantedSpaceFlag", { actor, flag })
      : t("auditActions.global.revokedSpaceFlag", { actor, flag });
  }

  if (/^(nsfw\.|content\.remove_media\.)/.test(entry.action))
    return `${actor} ${describeStaffAction(entry.action, t)}`;

  const takedownMatch = entry.action.match(/^content\.takedown\.(.+)$/);
  if (takedownMatch) {
    return t("auditActions.global.tookDownContent", {
      actor,
      type: takedownMatch[1],
    });
  }

  if (entry.action === "space.delete") {
    return t("auditActions.global.shutDownSpace", { actor });
  }

  if (entry.action === "space.lockdown") {
    return t("auditActions.global.lockedDownSpace", { actor });
  }

  if (entry.action === "changelog.publish") {
    return t("auditActions.global.publishedChangelog", { actor });
  }

  if (entry.action === "changelog.delete") {
    return t("auditActions.global.deletedChangelog", { actor });
  }

  return `${actor} performed ${entry.action} on ${target}`;
};

const StaffActivityScreen = () => {
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const { navigate } = useAppNavigation();

  const [actorId, setActorId] = useState<string>(ANY);
  const [category, setCategory] = useState<string>(ANY);

  const effectiveActorId = actorId === ANY ? undefined : actorId;
  const effectiveCategory = category === ANY ? undefined : category;

  const { data: actors = [] } = useQuery({
    queryKey: ["staff-actors"],
    queryFn: async () => {
      const ack = await app.gateway.listStaffActors();
      if (!ack.ok) throw new Error(ack.message);
      return ack.actors;
    },
    enabled: isStaff,
  });

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["staff-all-actions", effectiveActorId, effectiveCategory],
    queryFn: async ({ pageParam }) => {
      const ack = await app.gateway.listStaffActions({
        actorId: effectiveActorId,
        category: effectiveCategory,
        before: pageParam,
      });
      if (!ack.ok) throw new Error(ack.message);
      return { actions: ack.actions, hasMore: ack.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.actions[lastPage.actions.length - 1]?.id
        : undefined,
    enabled: isStaff,
  });

  const actions = data?.pages.flatMap((page) => page.actions) ?? [];

  const openEntry = (entry: APIStaffAction) => {
    const spaceId = getActionSpaceId(entry);
    if (spaceId) {
      navigate({ pathname: "/staff/spaces/[spaceId]", params: { spaceId } });
      return;
    }

    if (entry.target)
      navigate({
        pathname: "/staff/users/[userId]",
        params: { userId: entry.target.id },
      });
  };

  if (!isStaff) return null;

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader title={t("pages.activity")} showBack backHref="/staff" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <FilterRow
          current={actorId}
          onChange={setActorId}
          options={[
            { value: ANY, label: t("activity.anyActor") },
            ...actors.map((actor) => ({
              value: actor.id,
              label: actor.globalName || actor.username,
            })),
          ]}
        />
        <FilterRow
          current={category}
          onChange={setCategory}
          options={[
            { value: ANY, label: t("activity.anyCategory") },
            ...categories.map(({ value, labelKey }) => ({
              value,
              label: t(labelKey),
            })),
          ]}
        />

        {isFetching && !isFetchingNextPage && actions.length === 0 && (
          <ListSkeleton label={t("home.loading")} count={6} leading="avatar" />
        )}

        {!isFetching && actions.length === 0 && (
          <Typography level="body-sm" textColor="muted">
            {error?.message || t("activity.empty")}
          </Typography>
        )}

        {actions.map((entry) => (
          <Pressable key={entry.id} onPress={() => openEntry(entry)}>
            <Paper
              variant="plain"
              style={{
                padding: 12,
                borderRadius: 10,
                flexDirection: "row",
                gap: 10,
                alignItems: "flex-start",
              }}
            >
              <ClockCounterClockwiseIcon
                size={16}
                style={{ marginTop: 3, opacity: 0.6 }}
              />
              <Box style={{ flex: 1, gap: 2 }}>
                <Typography level="body-sm">
                  {describeGlobalAction(entry, t)}
                </Typography>
                {entry.reason && (
                  <Typography level="body-xs" textColor="muted">
                    {entry.reason}
                  </Typography>
                )}
                <Typography level="body-xs" textColor="muted">
                  {dayjs(entry.createdAt).format("MMM D, YYYY h:mm A")}
                </Typography>
              </Box>
            </Paper>
          </Pressable>
        ))}

        {hasNextPage && (
          <Button
            color="neutral"
            variant="soft"
            disabled={isFetchingNextPage}
            onPress={() => fetchNextPage()}
          >
            {isFetchingNextPage ? t("home.loading") : t("home.loadMore")}
          </Button>
        )}
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffActivityScreen);
