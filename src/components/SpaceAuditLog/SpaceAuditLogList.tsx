import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import { SettingsSelectRow } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import {
  spaceAuditLogActions,
  type APISpaceAuditLogPage,
  type APIUser,
} from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SpaceAuditLogEntry } from "./SpaceAuditLogEntry";
import { userLabel } from "./spaceAuditLogLabels";

interface Props {
  spaceId: string;
}

const ALL = "all";

export const SpaceAuditLogList = observer(({ spaceId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const openOptions = useSettingsOptionSheet();
  const space = app.spaces.get(spaceId);

  const [userFilter, setUserFilter] = useState<string>(ALL);
  const [actionFilter, setActionFilter] = useState<string>(ALL);
  const [knownActors, setKnownActors] = useState<Map<string, APIUser>>(
    () => new Map(),
  );

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["space-audit-log", spaceId, userFilter, actionFilter],
    queryFn: async ({ pageParam }) => {
      const query: Record<string, string> = {};
      if (pageParam) query.before = pageParam;
      if (userFilter !== ALL) query.userId = userFilter;
      if (actionFilter !== ALL) query.action = actionFilter;

      return app.rest.get<APISpaceAuditLogPage>(
        `/spaces/${spaceId}/audit-log`,
        query,
      );
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.entries[lastPage.entries.length - 1]?.id
        : undefined,
  });

  const entries = data?.pages.flatMap((page) => page.entries) ?? [];

  const users = useMemo(() => {
    const map = new Map<string, APIUser>();
    for (const page of data?.pages ?? [])
      for (const user of page.users) map.set(user.id, user);
    return map;
  }, [data]);

  useEffect(() => {
    setKnownActors((previous) => {
      const next = new Map(previous);
      let changed = false;
      for (const page of data?.pages ?? [])
        for (const entry of page.entries) {
          if (!entry.actorId || next.has(entry.actorId)) continue;
          const actor = page.users.find((user) => user.id === entry.actorId);
          if (!actor) continue;
          next.set(actor.id, actor);
          changed = true;
        }
      return changed ? next : previous;
    });
  }, [data]);

  const actorOptions = [...knownActors.values()]
    .map((actor) => ({ value: actor.id, label: userLabel(actor) ?? actor.id }))
    .sort((first, second) => first.label.localeCompare(second.label));

  const actionOptions = spaceAuditLogActions.map((action) => ({
    value: action,
    label: t(`auditLog.actionNames.${action}`),
  }));

  const selectedActor = knownActors.get(userFilter);
  const selectedAction = actionOptions.find(
    (option) => option.value === actionFilter,
  );
  const filtered = userFilter !== ALL || actionFilter !== ALL;

  return (
    <Box gap={4}>
      <Box gap={3}>
        <SettingsSelectRow
          title={t("auditLog.filterMember")}
          value={userLabel(selectedActor) ?? t("auditLog.allMembers")}
          onPress={() =>
            openOptions({
              key: `space-audit-log-member-${spaceId}`,
              title: t("auditLog.filterMember"),
              options: [
                { value: ALL, label: t("auditLog.allMembers") },
                ...actorOptions,
              ],
              selected: userFilter,
              onSelect: setUserFilter,
            })
          }
        />
        <SettingsSelectRow
          title={t("auditLog.filterAction")}
          value={selectedAction?.label ?? t("auditLog.allActions")}
          onPress={() =>
            openOptions({
              key: `space-audit-log-action-${spaceId}`,
              title: t("auditLog.filterAction"),
              size: "tall",
              options: [
                { value: ALL, label: t("auditLog.allActions") },
                ...actionOptions,
              ],
              selected: actionFilter,
              onSelect: setActionFilter,
            })
          }
        />
      </Box>

      {isFetching && entries.length === 0 && (
        <ListSkeleton label={t("auditLog.loading")} count={4} lines={2} />
      )}

      {!isFetching && entries.length === 0 && (
        <Box py={8} alignItems="center">
          <Typography level="body-sm" textColor="muted">
            {error
              ? t("auditLog.error")
              : filtered
                ? t("auditLog.emptyFiltered")
                : t("auditLog.empty")}
          </Typography>
        </Box>
      )}

      {entries.length > 0 && (
        <Box gap={2}>
          {entries.map((entry) => (
            <SpaceAuditLogEntry
              key={entry.id}
              entry={entry}
              space={space}
              users={users}
            />
          ))}
        </Box>
      )}

      {hasNextPage && (
        <Button
          color="neutral"
          variant="soft"
          disabled={isFetchingNextPage}
          onPress={() => void fetchNextPage()}
        >
          {isFetchingNextPage ? t("auditLog.loading") : t("auditLog.loadMore")}
        </Button>
      )}
    </Box>
  );
});
