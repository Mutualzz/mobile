import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetField } from "@components/Sheet/SheetField";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { Button } from "@components/Button";
import { Box, Typography } from "@mutualzz/ui-native";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

interface MemberTimeoutPageProps {
  member: SpaceMember;
}

const TIMEOUT_DURATIONS = [
  { key: "seconds60", seconds: 60 },
  { key: "minutes5", seconds: 300 },
  { key: "minutes10", seconds: 600 },
  { key: "hour1", seconds: 3600 },
  { key: "day1", seconds: 86400 },
  { key: "week1", seconds: 604800 },
] as const;

export const MemberTimeoutPage = observer(
  ({ member }: MemberTimeoutPageProps) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { t } = useTranslation("space");
    const [durationSeconds, setDurationSeconds] = useState<number>(
      TIMEOUT_DURATIONS[0].seconds,
    );
    const [reason, setReason] = useState("");
    const name = member.user?.displayName ?? member.user?.username ?? "";

    const durations = useMemo(
      () =>
        TIMEOUT_DURATIONS.map((duration) => ({
          seconds: duration.seconds,
          label: t(`moderation.timeoutDurations.${duration.key}`),
        })),
      [t],
    );

    const { mutate: timeOutMember, isPending } = useMutation({
      mutationKey: ["member-timeout", member.spaceId, member.id],
      mutationFn: () =>
        member.updateTimeout(
          new Date(Date.now() + durationSeconds * 1000),
          reason,
        ),
      onSuccess: async () => {
        await page.close();
        app.toasts.success(t("moderation.timeoutSuccess", { name }));
      },
      onError: (error: Error) => {
        app.toasts.error(error.message);
      },
    });

    return (
      <SheetConfirmPage
        description={t("moderation.timeoutBody", { name })}
        confirmLabel={t("actions.timeout")}
        pending={isPending}
        onConfirm={() => timeOutMember()}
      >
        <Box gap={0.75}>
          <Box px={0.5}>
            <Typography
              level="body-xs"
              weight={600}
              textColor="muted"
              accessibilityRole="header"
              style={{ textTransform: "uppercase" }}
            >
              {t("moderation.timeoutDuration")}
            </Typography>
          </Box>
          <Box flexDirection="row" flexWrap="wrap" gap={0.75}>
            {durations.map((duration) => {
              const selected = durationSeconds === duration.seconds;
              return (
                <Button
                  key={duration.seconds}
                  size="sm"
                  variant={selected ? "solid" : "soft"}
                  color={selected ? "primary" : "neutral"}
                  disabled={isPending}
                  accessibilityState={{ selected }}
                  onPress={() => setDurationSeconds(duration.seconds)}
                >
                  {duration.label}
                </Button>
              );
            })}
          </Box>
        </Box>
        <SheetField
          label={t("moderation.reasonForTimeout")}
          autoCapitalize="sentences"
          value={reason}
          editable={!isPending}
          onChangeText={setReason}
        />
      </SheetConfirmPage>
    );
  },
);
