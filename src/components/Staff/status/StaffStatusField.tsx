import { Box, Typography } from "@mutualzz/ui-native";
import type { ReactNode } from "react";

export const StaffStatusField = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <Box gap={1} flex={1} minWidth={0}>
    <Typography level="body-xs" textColor="muted">
      {label}
    </Typography>
    {children}
  </Box>
);
