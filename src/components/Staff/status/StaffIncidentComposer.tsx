import { Button } from "@components/Button";
import {
  INCIDENT_IMPACTS,
  INCIDENT_STATUSES,
  type IncidentImpact,
  type IncidentStatus,
  monitorNameKey,
  refreshStatusQueries,
  type StatusMonitor,
} from "@components/Status/statusApi";
import {
  SettingsCard,
  SettingsSelectRow,
} from "@components/UserSettings/SettingsField";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import { Box, Checkbox, Input } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StaffStatusField } from "./StaffStatusField";

const OPEN_STATUSES = INCIDENT_STATUSES.filter(
  (status) => status !== "resolved",
);

export const StaffIncidentComposer = observer(
  ({ monitors }: { monitors: StatusMonitor[] }) => {
    const app = useAppStore();
    const queryClient = useQueryClient();
    const openOptions = useSettingsOptionSheet();
    const { t } = useTranslation("staff");
    const { t: tCommon } = useTranslation("common");
    const [title, setTitle] = useState("");
    const [impact, setImpact] = useState<IncidentImpact>("minor");
    const [status, setStatus] = useState<IncidentStatus>("investigating");
    const [message, setMessage] = useState("");
    const [monitorIds, setMonitorIds] = useState<string[]>([]);

    const canPost = title.trim().length > 0 && message.trim().length > 0;

    const postMutation = useMutation({
      mutationFn: () =>
        app.rest.post("/staff/status/incidents", {
          title: title.trim(),
          impact,
          status,
          body: message.trim(),
          monitorIds,
        }),
      onSuccess: () => {
        app.toasts.success(t("statusAdmin.incidents.posted"));
        setTitle("");
        setMessage("");
        setMonitorIds([]);
        setImpact("minor");
        setStatus("investigating");
        void refreshStatusQueries(queryClient);
      },
      onError: () => app.toasts.error(t("statusAdmin.errors.generic")),
    });

    const toggleMonitor = (monitorId: string) =>
      setMonitorIds((current) =>
        current.includes(monitorId)
          ? current.filter((id) => id !== monitorId)
          : [...current, monitorId],
      );

    return (
      <SettingsCard
        title={t("statusAdmin.incidents.new")}
        description={t("statusAdmin.incidents.newDescription")}
        gap={12}
      >
        <StaffStatusField label={t("statusAdmin.incidents.title")}>
          <Input value={title} maxLength={120} onChangeText={setTitle} />
        </StaffStatusField>
        <SettingsSelectRow
          title={t("statusAdmin.incidents.impact")}
          value={tCommon(`statusPage.impact.${impact}`)}
          onPress={() =>
            openOptions({
              key: "staff-incident-impact",
              title: t("statusAdmin.incidents.impact"),
              options: INCIDENT_IMPACTS.map((option) => ({
                value: option,
                label: tCommon(`statusPage.impact.${option}`),
              })),
              selected: impact,
              onSelect: (value) => setImpact(value as IncidentImpact),
            })
          }
        />
        <SettingsSelectRow
          title={t("statusAdmin.incidents.status")}
          value={tCommon(`statusPage.incidentStatus.${status}`)}
          onPress={() =>
            openOptions({
              key: "staff-incident-status",
              title: t("statusAdmin.incidents.status"),
              options: OPEN_STATUSES.map((option) => ({
                value: option,
                label: tCommon(`statusPage.incidentStatus.${option}`),
              })),
              selected: status,
              onSelect: (value) => setStatus(value as IncidentStatus),
            })
          }
        />
        <StaffStatusField label={t("statusAdmin.incidents.message")}>
          <Input
            value={message}
            maxLength={2000}
            multiline
            style={{ minHeight: 96, textAlignVertical: "top" }}
            onChangeText={setMessage}
          />
        </StaffStatusField>
        {monitors.length > 0 ? (
          <StaffStatusField label={t("statusAdmin.incidents.affected")}>
            <Box flexDirection="row" flexWrap="wrap" gap={2}>
              {monitors.map((monitor) => {
                const nameKey = monitorNameKey(monitor.id);
                return (
                  <Checkbox
                    key={monitor.id}
                    checked={monitorIds.includes(monitor.id)}
                    onChange={() => toggleMonitor(monitor.id)}
                    label={nameKey ? tCommon(nameKey) : monitor.name}
                  />
                );
              })}
            </Box>
          </StaffStatusField>
        ) : null}
        <Box flexDirection="row" justifyContent="flex-end">
          <Button
            loading={postMutation.isPending}
            disabled={!canPost || postMutation.isPending}
            onPress={() => postMutation.mutate()}
          >
            {t("statusAdmin.incidents.post")}
          </Button>
        </Box>
      </SettingsCard>
    );
  },
);
