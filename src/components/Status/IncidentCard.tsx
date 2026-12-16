import { Paper } from "@components/Paper";
import { Box, Divider, Typography, useTheme } from "@mutualzz/ui-native";
import dayjs from "dayjs";
import { Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { type Incident, monitorNameKey, type StatusMonitor } from "./statusApi";

interface IncidentCardProps {
  incident: Incident;
  monitors: StatusMonitor[];
  trailing?: ReactNode;
  footer?: ReactNode;
}

export const IncidentCard = ({
  incident,
  monitors,
  trailing,
  footer,
}: IncidentCardProps) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();

  const color =
    incident.resolvedAt !== null
      ? theme.colors.success
      : incident.impact === "major"
        ? theme.colors.danger
        : theme.colors.warning;

  const affectedNames = incident.monitorIds.map((monitorId) => {
    const nameKey = monitorNameKey(monitorId);
    if (nameKey) return t(nameKey);
    return (
      monitors.find((monitor) => monitor.id === monitorId)?.name ?? monitorId
    );
  });

  return (
    <Paper
      variant="outlined"
      py={3}
      px={4}
      gap={2}
      borderRadius={12}
      borderLeftWidth={4}
      borderLeftColor={color}
    >
      <Box flexDirection="row" alignItems="flex-start" gap={2}>
        <Box flex={1} minWidth={0} gap={0.5}>
          <Typography level="body-md" weight="bold">
            {incident.title}
          </Typography>
          <Typography level="body-sm" textColor="muted">
            {t(`statusPage.impact.${incident.impact}`)}
            {affectedNames.length > 0
              ? ` · ${t("statusPage.affects", { services: affectedNames.join(", ") })}`
              : ""}
          </Typography>
        </Box>
        {trailing}
      </Box>
      <Box gap={1.5}>
        {incident.updates.map((update, index) => (
          <Fragment key={update.id}>
            {index > 0 ? (
              <Divider lineColor="muted" style={{ opacity: 0.25 }} />
            ) : null}
            <Box gap={0.5}>
              <Box flexDirection="row" alignItems="baseline" gap={1.5}>
                <Typography
                  level="body-sm"
                  weight="bold"
                  style={index === 0 ? { color } : undefined}
                >
                  {t(`statusPage.incidentStatus.${update.status}`)}
                </Typography>
                <Typography level="body-xs" textColor="muted">
                  {dayjs(update.createdAt).format("MMM D, h:mm A")}
                </Typography>
              </Box>
              <Typography level="body-sm">{update.body}</Typography>
            </Box>
          </Fragment>
        ))}
      </Box>
      {footer}
    </Paper>
  );
};
