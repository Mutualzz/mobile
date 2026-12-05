import { Button } from "@components/Button";
import { ListSkeleton } from "@components/Skeletons";
import { TicketRow } from "@components/Support/TicketRow";
import { useSupportTickets } from "@components/Support/useSupportTickets";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { PlusIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, View } from "react-native";

export default observer(function SupportTicketsScreen() {
  const { t } = useTranslation("common");
  const { navigate } = useAppNavigation();
  const {
    data: tickets = [],
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useSupportTickets();

  return (
    <SettingsScreen title={t("support.myTickets")} contentStyle={styles.flex}>
      <View style={styles.newTicket}>
        <Button
          fullWidth
          variant="soft"
          color="neutral"
          startDecorator={<PlusIcon weight="bold" size={16} />}
          onPress={() => navigate("/settings/support/new")}
        >
          {t("support.newTicket")}
        </Button>
      </View>
      <FlatList
        data={tickets}
        keyExtractor={(ticket) => ticket.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: ticket }) => (
          <TicketRow
            ticket={ticket}
            statusLabel={t(`support.status.${ticket.status}`)}
            caption={t(`support.categories.${ticket.category}`)}
            onPress={() =>
              navigate({
                pathname: "/settings/support/[ticketId]",
                params: { ticketId: ticket.id },
              })
            }
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <ListSkeleton
              label={t("support.loadingTickets")}
              count={5}
              leading="icon"
              lines={2}
            />
          ) : (
            <Typography level="body-sm" textColor="muted" style={styles.empty}>
              {t("support.noTickets")}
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
              {isFetchingNextPage
                ? t("support.loadingTickets")
                : t("support.loadMore")}
            </Button>
          ) : null
        }
      />
    </SettingsScreen>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  newTicket: {
    paddingHorizontal: 14,
    paddingVertical: 10,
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
