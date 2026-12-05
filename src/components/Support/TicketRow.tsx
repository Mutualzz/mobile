import type { APISupportTicket } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import { Pressable, StyleSheet, View } from "react-native";
import { ticketCategoryIcons } from "./supportTickets";
import { TicketStatusChip } from "./TicketStatusChip";

interface Props {
  ticket: APISupportTicket;
  statusLabel: string;
  caption: string;
  onPress: () => void;
}

export const TicketRow = ({ ticket, statusLabel, caption, onPress }: Props) => {
  const { theme } = useTheme();
  const CategoryIcon = ticketCategoryIcons[ticket.category];
  const primaryText = theme.typography.colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${ticket.subject}, ${statusLabel}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && {
          backgroundColor: formatColor(primaryText, {
            alpha: 8,
            format: "hexa",
          }),
        },
      ]}
    >
      <View
        style={[
          styles.icon,
          {
            backgroundColor: formatColor(primaryText, {
              alpha: 8,
              format: "hexa",
            }),
          },
        ]}
      >
        <CategoryIcon size={19} color={String(primaryText)} />
      </View>
      <View style={styles.text}>
        <Typography level="body-sm" weight={600} truncate="single">
          {ticket.subject}
        </Typography>
        <Typography level="body-xs" textColor="muted" truncate="single">
          {caption} · {dayjs(ticket.lastMessageAt).fromNow()}
        </Typography>
        <TicketStatusChip status={ticket.status} label={statusLabel} />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 10,
    borderRadius: 12,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
});
