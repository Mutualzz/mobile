import { Button } from "@components/Button";
import { Screen } from "@components/Screen/Screen";
import { ListSkeleton } from "@components/Skeletons";
import { StaffHeader } from "@components/Staff/StaffHeader";
import { StaffIncidentComposer } from "@components/Staff/status/StaffIncidentComposer";
import { StaffIncidentItem } from "@components/Staff/status/StaffIncidentItem";
import { StaffMaintenanceCard } from "@components/Staff/status/StaffMaintenanceCard";
import {
  STATUS_PAGE_URL,
  useIncidents,
  useStatus,
} from "@components/Status/statusApi";
import { useRequireStaffAccess } from "@hooks/useRequireStaffAccess";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { ArrowSquareOutIcon } from "phosphor-react-native";
import { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Linking, ScrollView } from "react-native";

const SectionLabel = ({ children }: { children: ReactNode }) => (
  <Typography level="body-sm" weight="bold" textColor="muted">
    {children}
  </Typography>
);

const StaffStatusScreen = () => {
  const { t } = useTranslation("staff");
  const { isStaff } = useRequireStaffAccess();
  const app = useAppStore();
  const router = useRouter();
  const { theme } = useTheme();
  const isDeveloper = !!app.account?.isDeveloper;
  const status = useStatus();
  const incidents = useIncidents();

  useEffect(() => {
    if (isStaff && !isDeveloper) router.replace("/staff");
  }, [isStaff, isDeveloper, router]);

  if (!isStaff || !isDeveloper) return null;

  const monitors = status.data?.groups.flatMap((group) => group.monitors) ?? [];
  const allIncidents = incidents.data?.incidents ?? [];
  const ongoing = allIncidents.filter(
    (incident) => incident.resolvedAt === null,
  );
  const resolved = allIncidents.filter(
    (incident) => incident.resolvedAt !== null,
  );

  const body = () => {
    if (status.isPending)
      return <ListSkeleton label={t("home.loading")} count={4} />;

    if (!status.data)
      return (
        <Typography level="body-sm" textColor="muted">
          {t("statusAdmin.errors.load")}
        </Typography>
      );

    return (
      <>
        <StaffMaintenanceCard maintenance={status.data.maintenance} />
        <StaffIncidentComposer monitors={monitors} />

        <SectionLabel>{t("statusAdmin.incidents.ongoing")}</SectionLabel>
        {ongoing.length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("statusAdmin.incidents.none")}
          </Typography>
        ) : (
          ongoing.map((incident) => (
            <StaffIncidentItem
              key={`${incident.id}-${incident.status}`}
              incident={incident}
              monitors={monitors}
            />
          ))
        )}

        {resolved.length > 0 ? (
          <>
            <SectionLabel>
              {t("statusAdmin.incidents.recent", {
                days: incidents.data?.days ?? 14,
              })}
            </SectionLabel>
            {resolved.map((incident) => (
              <StaffIncidentItem
                key={incident.id}
                incident={incident}
                monitors={monitors}
              />
            ))}
          </>
        ) : null}
      </>
    );
  };

  return (
    <Screen style={{ flexDirection: "column" }}>
      <StaffHeader title={t("pages.status")} showBack backHref="/staff" />
      <ScrollView keyboardShouldPersistTaps="handled">
        <Box p={4} gap={4}>
          <Box flexDirection="row" justifyContent="flex-end">
            <Button
              size="sm"
              variant="soft"
              startDecorator={
                <ArrowSquareOutIcon size={16} color={theme.colors.primary} />
              }
              onPress={() => {
                Linking.openURL(STATUS_PAGE_URL).catch(() => undefined);
              }}
            >
              {t("statusAdmin.openPage")}
            </Button>
          </Box>
          {body()}
        </Box>
      </ScrollView>
    </Screen>
  );
};

export default observer(StaffStatusScreen);
