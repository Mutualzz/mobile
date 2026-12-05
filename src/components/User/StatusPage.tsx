import { IconButton } from "@components/IconButton";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { StatusBadge } from "@components/StatusBadge";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { STATUS_DURATION_OPTIONS } from "@mutualzz/client";
import type { PresenceStatus } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { CheckIcon, ClockIcon } from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const STATUS_BADGE_SIZE = 28;
const CLOCK_ICON_SIZE = 20;

const STATUS_ORDER: PresenceStatus[] = ["online", "idle", "dnd", "invisible"];

const STATUS_DESCRIPTION_KEYS: Partial<Record<PresenceStatus, string>> = {
  idle: "status.idleDescription",
  dnd: "status.dndDescription",
  invisible: "status.invisibleDescription",
};

interface StatusDurationPageProps {
  status: PresenceStatus;
  onDone: () => void;
}

const StatusDurationPage = ({ status, onDone }: StatusDurationPageProps) => {
  const { t } = useTranslation("common");
  const app = useAppStore();

  const apply = (durationMs: number | null) => {
    if (durationMs == null) {
      app.gateway.clearScheduledStatus();
      app.gateway.setStatus(status, { persist: true });
    } else {
      app.gateway.scheduleStatus({ status, durationMs });
    }
    onDone();
  };

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {STATUS_DURATION_OPTIONS.map((option) => (
            <SheetRow
              key={`${option.labelKey}:${option.count ?? "forever"}`}
              label={
                option.count == null
                  ? t(option.labelKey)
                  : t(option.labelKey, { count: option.count })
              }
              onPress={() => apply(option.durationMs)}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

const StatusPage = observer(() => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const { theme } = useTheme();
  const page = useSheetPage();
  const presence = app.presence.get(app.account?.id ?? "");
  const activeStatus = presence?.status;

  const setStatus = (status: PresenceStatus) => {
    app.gateway.clearScheduledStatus();
    app.gateway.setStatus(status, { persist: true });
    page.pop();
  };

  const openDuration = (status: PresenceStatus) =>
    page.push(<StatusDurationPage status={status} onDone={page.pop} />, {
      key: `status-duration-${status}`,
      title: t("status.clearOnlineAfter"),
      subtitle: t(`status.${status}`),
    });

  if (!presence) return <SheetPage />;

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {STATUS_ORDER.map((status) => {
            const active = activeStatus === status;
            const descriptionKey = STATUS_DESCRIPTION_KEYS[status];

            return (
              <SheetRow
                key={status}
                label={t(`status.${status}`)}
                description={descriptionKey ? t(descriptionKey) : undefined}
                start={
                  <StatusBadge
                    inPicker
                    status={status}
                    size={STATUS_BADGE_SIZE}
                    showInvisible={status === "invisible"}
                  />
                }
                checked={active}
                selectionRole="radio"
                end={
                  <View style={styles.end}>
                    {active ? (
                      <CheckIcon
                        size={CLOCK_ICON_SIZE}
                        weight="bold"
                        color={theme.colors.success}
                      />
                    ) : null}
                    <IconButton
                      variant="plain"
                      padding={12}
                      accessibilityLabel={`${t("status.clearOnlineAfter")}, ${t(`status.${status}`)}`}
                      onPress={() => openDuration(status)}
                    >
                      <ClockIcon
                        size={CLOCK_ICON_SIZE}
                        color={theme.typography.colors.muted}
                      />
                    </IconButton>
                  </View>
                }
                onPress={() => setStatus(status)}
              />
            );
          })}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

export function useStatusPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("common");

  return useCallback(
    () =>
      push(<StatusPage />, {
        key: "change-online-status",
        title: t("customStatus.changeStatus"),
      }),
    [push, t],
  );
}

const styles = StyleSheet.create({
  end: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
