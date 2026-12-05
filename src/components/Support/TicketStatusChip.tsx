import type { SupportTicketStatus } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { StyleSheet, View } from "react-native";
import { ticketStatusColors } from "./supportTickets";

interface Props {
  status: SupportTicketStatus;
  label: string;
}

export const TicketStatusChip = ({ status, label }: Props) => {
  const { theme } = useTheme();
  const color = theme.colors[ticketStatusColors[status]];

  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: formatColor(color, { alpha: 16, format: "hexa" }),
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: String(color) }]} />
      <Typography level="body-xs" weight={600}>
        {label}
      </Typography>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingVertical: 2,
    paddingLeft: 7,
    paddingRight: 9,
    borderRadius: 999,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
