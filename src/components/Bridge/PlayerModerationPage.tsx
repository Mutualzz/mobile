import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import {
  useBridgeDetail,
  useBridgeServerLabel,
} from "@hooks/useBridgeInventory";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { knownPlayersQueryKey, type ModerationResult } from "@mutualzz/client";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { CheckCircleIcon, CheckIcon, XIcon } from "phosphor-react-native";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const MAX_REASON_LENGTH = 200;
const RESULT_ICON_SIZE = 18;

export type PlayerModerationAction = "kick" | "ban";

export interface PlayerModerationTarget {
  spaceId: string;
  bridgeId: string;
  action: PlayerModerationAction;
  minecraftUuid: string;
  minecraftName: string;
}

const PlayerModerationPage = observer(
  ({
    spaceId,
    bridgeId,
    action,
    minecraftUuid,
  }: Omit<PlayerModerationTarget, "minecraftName">) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { theme } = useTheme();
    const { t } = useTranslation("settings");
    const queryClient = useQueryClient();
    const labelFor = useBridgeServerLabel(bridgeId);
    const { data: bridge } = useBridgeDetail(bridgeId);
    const [reason, setReason] = useState("");
    const [results, setResults] = useState<ModerationResult[] | null>(null);
    const isBan = action === "ban";
    const { setDismissible } = page;

    const { mutate, isPending, error } = useMutation({
      mutationFn: () =>
        app.rest.post<{ results: ModerationResult[] }>(
          `/spaces/${spaceId}/bridge/players/${minecraftUuid}/${action}`,
          { reason: reason.trim() || undefined },
        ),
      onSuccess: (data) => {
        setResults(data.results);
        if (!isBan) return;
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        void queryClient.invalidateQueries({
          queryKey: knownPlayersQueryKey(bridgeId),
        });
      },
    });

    useEffect(() => {
      setDismissible(!isPending);
    }, [isPending, setDismissible]);

    const leave = () => (page.isRoot ? void page.close() : page.pop());

    if (results)
      return (
        <SheetPage
          footer={
            <SheetFooter
              label={t("minecraftBridge.done")}
              onPress={() => void page.close()}
            />
          }
        >
          <SheetSection>
            {isBan ? (
              <SheetRow
                label={t("minecraftBridge.removedFromBridge")}
                start={
                  <CheckCircleIcon
                    size={RESULT_ICON_SIZE}
                    weight="fill"
                    color={theme.colors.success}
                  />
                }
              />
            ) : null}
            {results.length === 0 ? (
              <SheetRow label={t("minecraftBridge.noServersConnected")} />
            ) : (
              results.map((result) => (
                <SheetRow
                  key={result.serverId}
                  label={`${labelFor(result.serverId)}: ${result.message}`}
                  danger={!result.ok}
                  start={
                    result.ok ? (
                      <CheckIcon
                        size={RESULT_ICON_SIZE}
                        weight="bold"
                        color={theme.colors.success}
                      />
                    ) : (
                      <XIcon
                        size={RESULT_ICON_SIZE}
                        weight="bold"
                        color={theme.colors.danger}
                      />
                    )
                  }
                />
              ))
            )}
            {isBan && !results.some((result) => result.ok) ? (
              <SheetRow label={t("minecraftBridge.banInGameLater")} />
            ) : null}
          </SheetSection>
        </SheetPage>
      );

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={t(
              isBan ? "minecraftBridge.ban" : "minecraftBridge.kickFromServer",
            )}
            danger
            pending={isPending}
            onPress={() => mutate()}
            onCancel={leave}
          />
        }
      >
        <View style={styles.body}>
          <Typography level="body-sm" textColor="muted">
            {t(
              isBan
                ? "minecraftBridge.banDescription"
                : "minecraftBridge.kickDescription",
            )}
          </Typography>
          {isBan && bridge?.moderationServers?.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.banInGameLater")}
            </Typography>
          ) : null}
          <SheetField
            label={t("minecraftBridge.moderationReason")}
            value={reason}
            onChangeText={setReason}
            maxLength={MAX_REASON_LENGTH}
            placeholder={t("minecraftBridge.moderationReasonPlaceholder")}
            error={error?.message}
          />
        </View>
      </SheetPage>
    );
  },
);

function moderationTitle(
  t: ReturnType<typeof useTranslation<"settings">>["t"],
  target: PlayerModerationTarget,
) {
  return t(
    target.action === "ban"
      ? "minecraftBridge.banTitle"
      : "minecraftBridge.kickTitle",
    { name: target.minecraftName },
  );
}

export function usePlayerModerationPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("settings");

  return useCallback(
    (target: PlayerModerationTarget) =>
      push(<PlayerModerationPage {...target} />, {
        key: `bridge-moderation-${target.action}-${target.minecraftUuid}`,
        title: moderationTitle(t, target),
      }),
    [push, t],
  );
}

export function usePlayerModerationSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("settings");

  return useCallback(
    (target: PlayerModerationTarget) =>
      show(<PlayerModerationPage {...target} />, {
        key: `bridge-moderation-${target.action}-${target.minecraftUuid}`,
        title: moderationTitle(t, target),
      }),
    [show, t],
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
  },
});
