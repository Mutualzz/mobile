import { Paper } from "@components/Paper";
import { Box, Typography } from "@mutualzz/ui-native";
import type { ReactNode } from "react";

interface Props {
  label: ReactNode;
  description?: string;
  count?: { value: number; max: number };
  headerAction?: ReactNode;
  children: ReactNode;
}

export const SpaceProfileField = ({
  label,
  description,
  count,
  headerAction,
  children,
}: Props) => (
  <Paper variant="outlined" style={{ borderRadius: 12, minWidth: 0 }}>
    <Box gap={2} px={4} py={3}>
      <Box flexDirection="row" alignItems="center" gap={2}>
        <Box gap={0.5} style={{ flex: 1, minWidth: 0 }}>
          <Box flexDirection="row" alignItems="center" gap={1.5}>
            <Typography level="body-md" weight="bold">
              {label}
            </Typography>
            {count && count.value > 0 ? (
              <Typography level="body-xs" textColor="muted">
                {count.value}/{count.max}
              </Typography>
            ) : null}
          </Box>
          {description ? (
            <Typography level="body-sm" textColor="muted">
              {description}
            </Typography>
          ) : null}
        </Box>
        {headerAction}
      </Box>
      {children}
    </Box>
  </Paper>
);
