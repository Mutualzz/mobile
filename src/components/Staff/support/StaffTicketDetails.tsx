import { Button } from "@components/Button";
import { TicketStatusChip } from "@components/Support/TicketStatusChip";
import { isTicketPending } from "@components/Support/supportTickets";
import { useAppStore } from "@hooks/useStores";
import type { APISupportTicketDetail } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useStaffTicketUpdate } from "./useStaffTickets";

const DetailRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <View style={styles.detailRow}>
    <Typography level="body-xs" textColor="muted">
      {label}
    </Typography>
    {children}
  </View>
);

export const StaffTicketDetails = observer(
  ({ ticket }: { ticket: APISupportTicketDetail }) => {
    const { t } = useTranslation("staff");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { theme } = useTheme();
    const { mutate: updateTicket, isPending: updating } = useStaffTicketUpdate(
      ticket.id,
    );

    const accountId = app.account?.id;
    const assignedToMe = !!accountId && ticket.assignedTo?.id === accountId;
    const platform = [
      ticket.platform,
      ticket.appVersion && `v${ticket.appVersion}`,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <View
        accessibilityLabel={t("support.details.title")}
        style={[
          styles.container,
          {
            borderBottomColor: formatColor(theme.typography.colors.primary, {
              alpha: 10,
              format: "hexa",
            }),
          },
        ]}
      >
        <View style={styles.rows}>
          <DetailRow label={t("support.details.user")}>
            <Typography level="body-sm">
              {ticket.user.globalName ? (
                <Typography level="body-sm" weight={700}>
                  {`${ticket.user.globalName} `}
                </Typography>
              ) : null}
              @{ticket.user.username}
            </Typography>
          </DetailRow>
          <DetailRow label={t("support.details.status")}>
            <TicketStatusChip
              status={ticket.status}
              label={t(`support.status.${ticket.status}`)}
            />
          </DetailRow>
          <DetailRow label={t("support.details.category")}>
            <Typography level="body-sm">
              {tCommon(`support.categories.${ticket.category}`)}
            </Typography>
          </DetailRow>
          {platform ? (
            <DetailRow label={t("support.details.platform")}>
              <Typography level="body-sm">{platform}</Typography>
            </DetailRow>
          ) : null}
          <DetailRow label={t("support.details.opened")}>
            <Typography level="body-sm">
              {dayjs(ticket.createdAt).format("MMM D, YYYY h:mm A")}
            </Typography>
          </DetailRow>
          <DetailRow label={t("support.details.assignee")}>
            <Typography level="body-sm">
              {ticket.assignedTo
                ? ticket.assignedTo.globalName || ticket.assignedTo.username
                : t("support.unassigned")}
            </Typography>
          </DetailRow>
        </View>
        <View style={styles.actions}>
          {accountId ? (
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              disabled={updating}
              onPress={() =>
                updateTicket({ assignedToId: assignedToMe ? null : accountId })
              }
            >
              {assignedToMe ? t("support.unassign") : t("support.assignToMe")}
            </Button>
          ) : null}
          {isTicketPending(ticket.status) ? (
            <>
              <Button
                size="sm"
                variant="soft"
                color="success"
                disabled={updating}
                onPress={() => updateTicket({ status: "resolved" })}
              >
                {t("support.resolve")}
              </Button>
              <Button
                size="sm"
                variant="soft"
                color="danger"
                disabled={updating}
                onPress={() => updateTicket({ status: "closed" })}
              >
                {t("support.close")}
              </Button>
            </>
          ) : null}
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rows: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 22,
    rowGap: 10,
  },
  detailRow: {
    gap: 3,
    maxWidth: "100%",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
