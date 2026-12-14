import type { APIChildSafetyIncident } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useTranslation } from "react-i18next";

const statusColors = {
  pending: "warning",
  submitted: "success",
  failed: "danger",
} as const;

export const ChildSafetyBadges = ({
  incident,
}: {
  incident: APIChildSafetyIncident;
}) => {
  const { t } = useTranslation("staff");

  return (
    <Box
      flexDirection="row"
      flexWrap="wrap"
      justifyContent="flex-end"
      alignItems="center"
      gap={2}
    >
      {incident.isTest && (
        <Typography level="body-xs" weight={700} textColor="muted">
          {t("childSafety.testBadge")}
        </Typography>
      )}
      {incident.legalHold && (
        <Typography level="body-xs" weight={700} color="primary">
          {t("childSafety.legalHoldBadge")}
        </Typography>
      )}
      {incident.purgedAt && (
        <Typography level="body-xs" weight={700} textColor="muted">
          {t("childSafety.purgedBadge")}
        </Typography>
      )}
      <Typography
        level="body-xs"
        weight={700}
        color={statusColors[incident.ncmecStatus]}
      >
        {t(`childSafety.status.${incident.ncmecStatus}`).toUpperCase()}
      </Typography>
    </Box>
  );
};
