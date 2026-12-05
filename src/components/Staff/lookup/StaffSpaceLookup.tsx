import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useDebouncedEffect } from "@hooks/useDebouncedEffect";
import { useAppStore } from "@hooks/useStores";
import { staffToggleableSpaceFlags } from "@mutualzz/bitfield";
import type { APIStaffSpace } from "@mutualzz/types";
import { Box, Input, Typography } from "@mutualzz/ui-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView } from "react-native";

const ANY_FLAG = "any";
const QUERY_KEY = "staff-spaces";
const flagOptions = [ANY_FLAG, ...staffToggleableSpaceFlags];

interface StaffSpacesPage {
  spaces: APIStaffSpace[];
  hasMore: boolean;
}

const StaffSpaceRow = ({ space }: { space: APIStaffSpace }) => {
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");
  const { navigate } = useAppNavigation();
  const ownerName = space.owner?.globalName ?? space.owner?.username;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        navigate({
          pathname: "/staff/spaces/[spaceId]",
          params: { spaceId: space.id },
        })
      }
    >
      {({ pressed }) => (
        <Paper
          variant={pressed ? "soft" : "plain"}
          style={{
            padding: 12,
            borderRadius: 10,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            minWidth: 0,
          }}
        >
          <SpaceIcon space={space} size="md" />
          <Box style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Box
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                minWidth: 0,
              }}
            >
              <Typography
                level="body-sm"
                weight={700}
                truncate="single"
                style={{ flexShrink: 1 }}
              >
                {space.name}
              </Typography>
              <SpaceBadge flags={space.flags} />
            </Box>
            <Typography level="body-xs" textColor="muted">
              {[
                ownerName ? t("spaces.ownedBy", { name: ownerName }) : null,
                tSpace("roles.memberCount", { count: space.memberCount }),
                space.vanityCode ? `/invite/${space.vanityCode}` : null,
              ]
                .filter(Boolean)
                .join(" • ")}
            </Typography>
            <Typography level="body-xs" textColor="muted" truncate="single">
              {space.id}
            </Typography>
          </Box>
        </Paper>
      )}
    </Pressable>
  );
};

export const StaffSpaceLookup = observer(() => {
  const { t } = useTranslation("staff");
  const app = useAppStore();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [flag, setFlag] = useState<string>(ANY_FLAG);

  useDebouncedEffect(
    () => {
      setDebouncedQuery(query);
    },
    [query],
    400,
  );

  const trimmedQuery = debouncedQuery.trim();
  const effectiveFlag = flag === ANY_FLAG ? undefined : flag;

  const {
    data,
    error,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: [QUERY_KEY, trimmedQuery, effectiveFlag],
    queryFn: async ({ pageParam }): Promise<StaffSpacesPage> => {
      const ack = await app.gateway.listStaffSpaces({
        query: trimmedQuery || undefined,
        flag: effectiveFlag,
        before: pageParam,
      });
      if (!ack.ok) throw new Error(ack.message);
      return { spaces: ack.spaces, hasMore: ack.hasMore };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.spaces[lastPage.spaces.length - 1]?.id
        : undefined,
  });

  const spaces = data?.pages.flatMap((page) => page.spaces) ?? [];

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <Typography level="body-sm" textColor="muted">
        {t("spaces.description")}
      </Typography>

      <Input
        value={query}
        maxLength={100}
        onChangeText={setQuery}
        placeholder={t("spaces.searchPlaceholder")}
        autoCapitalize="none"
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Box style={{ flexDirection: "row", gap: 8 }}>
          {flagOptions.map((option) => (
            <Button
              key={option}
              size="sm"
              variant={flag === option ? "solid" : "soft"}
              color={flag === option ? "primary" : "neutral"}
              onPress={() => setFlag(option)}
            >
              {option === ANY_FLAG ? t("home.anyFlag") : option}
            </Button>
          ))}
        </Box>
      </ScrollView>

      {isFetching && !isFetchingNextPage && spaces.length === 0 && (
        <Typography level="body-sm" textColor="muted">
          {t("home.searching")}
        </Typography>
      )}

      {error && !isFetching && (
        <Typography level="body-sm" variant="plain" color="danger">
          {error.message || t("spaces.loadError")}
        </Typography>
      )}

      {!isFetching && !error && spaces.length === 0 && (
        <Typography level="body-sm" textColor="muted">
          {t("spaces.empty")}
        </Typography>
      )}

      <Box style={{ gap: 8 }}>
        {spaces.map((space) => (
          <StaffSpaceRow key={space.id} space={space} />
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
      </Box>
    </ScrollView>
  );
});
