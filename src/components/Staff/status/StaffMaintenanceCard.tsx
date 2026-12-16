import { Button } from "@components/Button";
import {
  refreshStatusQueries,
  type StatusMaintenance,
} from "@components/Status/statusApi";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Box, Input, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StaffStatusField } from "./StaffStatusField";

const DEFAULT_MINUTES = "15";
const MAX_MINUTES = 1440;

export const StaffMaintenanceCard = observer(
  ({ maintenance }: { maintenance: StatusMaintenance | null }) => {
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { t } = useTranslation("staff");
    const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
    const [reason, setReason] = useState("");

    const minutesValue = Number(minutes);
    const validMinutes =
      Number.isInteger(minutesValue) &&
      minutesValue >= 1 &&
      minutesValue <= MAX_MINUTES;

    const startMutation = useMutation({
      mutationFn: () =>
        app.rest.post("/staff/status/maintenance", {
          minutes: minutesValue,
          reason: reason.trim() || null,
        }),
      onSuccess: () => {
        app.toasts.success(t("statusAdmin.maintenance.started"));
        setReason("");
        void refreshStatusQueries(queryClient);
      },
      onError: () => app.toasts.error(t("statusAdmin.errors.generic")),
    });

    const endMutation = useMutation({
      mutationFn: () => app.rest.delete("/staff/status/maintenance"),
      onSuccess: () => {
        app.toasts.success(t("statusAdmin.maintenance.ended"));
        void refreshStatusQueries(queryClient);
      },
      onError: () => app.toasts.error(t("statusAdmin.errors.generic")),
    });

    return (
      <SettingsCard
        title={t("statusAdmin.maintenance.title")}
        description={t("statusAdmin.maintenance.description")}
      >
        {maintenance ? (
          <Box flexDirection="row" alignItems="center" gap={2}>
            <Typography level="body-sm" style={{ flex: 1 }}>
              {t("statusAdmin.maintenance.running", {
                time: dayjs(maintenance.endsAt).format("h:mm A"),
              })}
              {maintenance.reason ? ` · ${maintenance.reason}` : ""}
            </Typography>
            <Button
              color="danger"
              variant="soft"
              loading={endMutation.isPending}
              disabled={endMutation.isPending}
              onPress={() => endMutation.mutate()}
            >
              {t("statusAdmin.maintenance.end")}
            </Button>
          </Box>
        ) : (
          <Box gap={2}>
            <Box flexDirection="row" gap={2}>
              <Box width={96}>
                <StaffStatusField label={t("statusAdmin.maintenance.minutes")}>
                  <Input
                    value={minutes}
                    keyboardType="number-pad"
                    maxLength={4}
                    onChangeText={setMinutes}
                  />
                </StaffStatusField>
              </Box>
              <StaffStatusField label={t("statusAdmin.maintenance.reason")}>
                <Input
                  placeholder={t("statusAdmin.maintenance.reasonPlaceholder")}
                  value={reason}
                  maxLength={200}
                  onChangeText={setReason}
                />
              </StaffStatusField>
            </Box>
            <Box flexDirection="row" justifyContent="flex-end">
              <Button
                loading={startMutation.isPending}
                disabled={!validMinutes || startMutation.isPending}
                onPress={() => startMutation.mutate()}
              >
                {t("statusAdmin.maintenance.start")}
              </Button>
            </Box>
          </Box>
        )}
      </SettingsCard>
    );
  },
);
