import { Button } from "@components/Button";
import { IncidentCard } from "@components/Status/IncidentCard";
import {
  INCIDENT_STATUSES,
  type Incident,
  type IncidentStatus,
  refreshStatusQueries,
  type StatusMonitor,
} from "@components/Status/statusApi";
import { SettingsSelectRow } from "@components/UserSettings/SettingsField";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { useSettingsOptionSheet } from "@hooks/useSettingsOptionSheet";
import { useAppStore } from "@hooks/useStores";
import { Box, Input, useTheme } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { TrashIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface StaffIncidentItemProps {
  incident: Incident;
  monitors: StatusMonitor[];
}

export const StaffIncidentItem = observer(
  ({ incident, monitors }: StaffIncidentItemProps) => {
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { theme } = useTheme();
    const confirmDelete = useConfirmDelete();
    const openOptions = useSettingsOptionSheet();
    const { t } = useTranslation("staff");
    const { t: tCommon } = useTranslation("common");
    const [status, setStatus] = useState<IncidentStatus>(incident.status);
    const [message, setMessage] = useState("");
    const isResolved = incident.resolvedAt !== null;

    const updateMutation = useMutation({
      mutationFn: () =>
        app.rest.post(`/staff/status/incidents/${incident.id}/updates`, {
          status,
          body: message.trim(),
        }),
      onSuccess: () => {
        app.toasts.success(t("statusAdmin.incidents.updated"));
        setMessage("");
        void refreshStatusQueries(queryClient);
      },
      onError: () => app.toasts.error(t("statusAdmin.errors.generic")),
    });

    const deleteMutation = useMutation({
      mutationFn: () =>
        app.rest.delete(`/staff/status/incidents/${incident.id}`),
      onSuccess: () => {
        app.toasts.success(t("statusAdmin.incidents.deleted"));
        void refreshStatusQueries(queryClient);
      },
      onError: () => app.toasts.error(t("statusAdmin.errors.generic")),
    });

    const handleDelete = () =>
      void confirmDelete({
        title: t("statusAdmin.incidents.deleteTitle"),
        description: t("statusAdmin.incidents.deleteConfirm", {
          title: incident.title,
        }),
        onConfirm: () => deleteMutation.mutateAsync(),
      });

    return (
      <IncidentCard
        incident={incident}
        monitors={monitors}
        trailing={
          <Button
            size="sm"
            variant="plain"
            color="danger"
            startDecorator={<TrashIcon size={16} color={theme.colors.danger} />}
            disabled={deleteMutation.isPending}
            onPress={handleDelete}
          >
            {t("statusAdmin.incidents.delete")}
          </Button>
        }
        footer={
          isResolved ? null : (
            <Box gap={2}>
              <Input
                value={message}
                maxLength={2000}
                multiline
                style={{ minHeight: 64, textAlignVertical: "top" }}
                onChangeText={setMessage}
              />
              <SettingsSelectRow
                title={t("statusAdmin.incidents.status")}
                value={tCommon(`statusPage.incidentStatus.${status}`)}
                onPress={() =>
                  openOptions({
                    key: `staff-incident-${incident.id}-status`,
                    title: t("statusAdmin.incidents.status"),
                    options: INCIDENT_STATUSES.map((option) => ({
                      value: option,
                      label: tCommon(`statusPage.incidentStatus.${option}`),
                    })),
                    selected: status,
                    onSelect: (value) => setStatus(value as IncidentStatus),
                  })
                }
              />
              <Box flexDirection="row" justifyContent="flex-end">
                <Button
                  loading={updateMutation.isPending}
                  disabled={!message.trim() || updateMutation.isPending}
                  onPress={() => updateMutation.mutate()}
                >
                  {t("statusAdmin.incidents.postUpdate")}
                </Button>
              </Box>
            </Box>
          )
        }
      />
    );
  },
);
