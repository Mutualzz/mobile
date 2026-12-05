import { Button } from "@components/Button";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { useStaffTickets } from "@components/Staff/support/useStaffTickets";
import { TicketRow } from "@components/Support/TicketRow";
import {
  ticketCategories,
  ticketStatuses,
} from "@components/Support/supportTickets";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import type {
  SupportTicketCategory,
  SupportTicketStatus,
} from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";

const ANY = "any";
type StatusFilter = SupportTicketStatus | typeof ANY;
type CategoryFilter = SupportTicketCategory | typeof ANY;

const statusFilters: StatusFilter[] = [...ticketStatuses, ANY];
const categoryFilters: CategoryFilter[] = [ANY, ...ticketCategories];

const FilterRow = <Value extends string>({
  values,
  current,
  getLabel,
  onChange,
}: {
  values: Value[];
  current: Value;
  getLabel: (value: Value) => string;
  onChange: (value: Value) => void;
}) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.filterRow}
  >
    {values.map((value) => (
      <Button
        key={value}
        size="sm"
        variant={current === value ? "solid" : "soft"}
        color={current === value ? "primary" : "neutral"}
        accessibilityState={{ selected: current === value }}
        onPress={() => onChange(value)}
      >
        {getLabel(value)}
      </Button>
    ))}
  </ScrollView>
);

export default observer(function StaffSupportScreen() {
  const { t } = useTranslation("staff");
  const { t: tCommon } = useTranslation("common");
  const { isStaff } = useRequireStaffAccess();
  const { navigate } = useAppNavigation();
  const [status, setStatus] = useState<StatusFilter>("open");
  const [category, setCategory] = useState<CategoryFilter>(ANY);

  const {
    data: tickets = [],
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useStaffTickets(
    {
      status: status === ANY ? undefined : status,
      category: category === ANY ? undefined : category,
    },
    isStaff,
  );

  if (!isStaff) return null;

  return (
    <Screen style={styles.screen}>
      <StaffHeader title={t("nav.support")} showBack backHref="/staff" />
      <View style={styles.filters}>
        <FilterRow
          values={statusFilters}
          current={status}
          onChange={setStatus}
          getLabel={(value) =>
            value === ANY
              ? t("support.anyStatus")
              : t(`support.status.${value}`)
          }
        />
        <FilterRow
          values={categoryFilters}
          current={category}
          onChange={setCategory}
          getLabel={(value) =>
            value === ANY
              ? t("support.anyCategory")
              : tCommon(`support.categories.${value}`)
          }
        />
      </View>
      <FlatList
        data={tickets}
        keyExtractor={(ticket) => ticket.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: ticket }) => (
          <TicketRow
            ticket={ticket}
            statusLabel={t(`support.status.${ticket.status}`)}
            caption={`@${ticket.user.username} · ${tCommon(
              `support.categories.${ticket.category}`,
            )}`}
            onPress={() =>
              navigate({
                pathname: "/staff/support/[ticketId]",
                params: { ticketId: ticket.id },
              })
            }
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <ListSkeleton
              label={t("home.loading")}
              count={5}
              leading="icon"
              lines={2}
            />
          ) : (
            <Typography level="body-sm" textColor="muted" style={styles.empty}>
              {t("support.empty")}
            </Typography>
          )
        }
        ListFooterComponent={
          hasNextPage ? (
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              disabled={isFetchingNextPage}
              onPress={() => void fetchNextPage()}
              style={styles.loadMore}
            >
              {isFetchingNextPage ? t("home.loading") : t("home.loadMore")}
            </Button>
          ) : null
        }
      />
    </Screen>
  );
});

const styles = StyleSheet.create({
  screen: {
    flexDirection: "column",
  },
  filters: {
    gap: 8,
    paddingVertical: 8,
  },
  filterRow: {
    gap: 8,
    paddingHorizontal: 16,
  },
  list: {
    paddingHorizontal: 10,
    paddingBottom: 24,
    gap: 2,
  },
  empty: {
    textAlign: "center",
    paddingVertical: 24,
    paddingHorizontal: 12,
  },
  loadMore: {
    alignSelf: "center",
    marginTop: 8,
  },
});
