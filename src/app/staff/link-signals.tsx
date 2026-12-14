import { Button } from "@components/Button";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { StaffHeader } from "@components/Staff/StaffHeader";
import {
  LINK_SIGNALS_KEY,
  LinkSignalCard,
} from "@components/Staff/linkSignals/LinkSignalCard";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import type { APILinkSignal, LinkSignalSubjectType } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

const PAGE_LIMIT = 50;
const subjectTypes: LinkSignalSubjectType[] = ["space", "user"];

const StaffLinkSignalsScreen = () => {
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const { navigate } = useAppNavigation();

  const [subjectType, setSubjectType] =
    useState<LinkSignalSubjectType>("space");

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [...LINK_SIGNALS_KEY, "list", subjectType],
    queryFn: ({ pageParam }) =>
      app.rest.get<APILinkSignal[]>("/staff/child-safety/link-signals", {
        type: subjectType,
        offset: pageParam,
        limit: PAGE_LIMIT,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_LIMIT ? pages.length * PAGE_LIMIT : undefined,
    enabled: isStaff,
  });

  const signals = data?.pages.flat() ?? [];

  const openSubject = (signal: APILinkSignal) =>
    navigate(
      (signal.subjectType === "space"
        ? `/staff/spaces/${signal.subjectId}`
        : `/staff/users/${signal.subjectId}`) as Href,
    );

  const subjectHeader = (signal: APILinkSignal) => {
    if (signal.subjectType === "space")
      return (
        <Box flexDirection="row" alignItems="center" gap={2}>
          {signal.space && <SpaceIcon space={signal.space} size={24} />}
          <Typography level="body-sm" weight={700} truncate="single">
            {signal.space?.name ?? t("linkSignals.deletedSpace")}
          </Typography>
          {signal.space?.lockedDown && (
            <Typography level="body-xs" weight={700} color="warning">
              {t("childSafety.lockedDown")}
            </Typography>
          )}
        </Box>
      );

    return (
      <Typography level="body-sm" weight={700} truncate="single">
        {signal.user
          ? signal.user.globalName || signal.user.username
          : t("linkSignals.deletedUser")}
      </Typography>
    );
  };

  if (!isStaff) return null;

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader title={t("nav.linkSignals")} showBack backHref="/staff" />
      <ScrollView>
        <Box p={4} gap={3}>
          <Typography level="body-sm" textColor="muted">
            {t("linkSignals.notice")}
          </Typography>

          <Box flexDirection="row" gap={2}>
            {subjectTypes.map((value) => (
              <Button
                key={value}
                size="sm"
                variant={subjectType === value ? "solid" : "soft"}
                color={subjectType === value ? "primary" : "neutral"}
                onPress={() => setSubjectType(value)}
              >
                {t(
                  value === "space"
                    ? "linkSignals.spaces"
                    : "linkSignals.users",
                )}
              </Button>
            ))}
          </Box>

          {isFetching && signals.length === 0 && (
            <ListSkeleton label={t("home.loading")} count={4} lines={2} />
          )}

          {error && (
            <Typography level="body-sm" color="danger">
              {error instanceof Error
                ? error.message
                : t("linkSignals.errorLoad")}
            </Typography>
          )}

          {!isFetching && !error && signals.length === 0 && (
            <Typography level="body-sm" textColor="muted">
              {t("linkSignals.empty")}
            </Typography>
          )}

          <Box gap={2}>
            {signals.map((signal) => (
              <LinkSignalCard
                key={`${signal.subjectType}-${signal.subjectId}`}
                signal={signal}
                header={subjectHeader(signal)}
                onOpen={() => openSubject(signal)}
              />
            ))}
          </Box>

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
        </Box>
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffLinkSignalsScreen);
