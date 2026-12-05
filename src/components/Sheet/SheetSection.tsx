import { Paper } from "@components/Paper";
import { Divider, Typography } from "@mutualzz/ui-native";
import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

interface SheetSectionProps {
  label?: string;
  children?: ReactNode;
}

export function SheetSection({ label, children }: SheetSectionProps) {
  const rows = Children.toArray(children).filter(isValidElement);
  if (rows.length === 0) return null;
  const hasStartSlot = rows.some(
    (row) => (row.props as { start?: ReactNode }).start != null,
  );

  return (
    <View style={styles.section}>
      {label ? (
        <Typography
          level="body-xs"
          weight={600}
          textColor="muted"
          accessibilityRole="header"
          style={styles.label}
        >
          {label}
        </Typography>
      ) : null}
      <Paper style={styles.card}>
        {rows.map((row, index) => (
          <Fragment key={row.key ?? index}>
            {index > 0 ? (
              <Divider
                lineColor="muted"
                style={[
                  styles.divider,
                  hasStartSlot ? styles.startSlotDivider : null,
                ]}
              />
            ) : null}
            {row}
          </Fragment>
        ))}
      </Paper>
    </View>
  );
}

export function SheetSections({ children }: { children?: ReactNode }) {
  return <View style={styles.sections}>{children}</View>;
}

const styles = StyleSheet.create({
  sections: {
    gap: 16,
  },
  section: {
    gap: 6,
  },
  label: {
    textTransform: "uppercase",
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: 12,
    overflow: "hidden",
  },
  divider: {
    marginLeft: 16,
    opacity: 0.5,
  },
  startSlotDivider: {
    marginLeft: 52,
  },
});
