import type { BridgeDetail, MinecraftLink } from "@app-types/bridge";
import { Button } from "@components/Button";
import { DeleteBridgeSheet } from "@components/UserSettings/DeleteBridgeSheet";
import { useOpenBottomSheet } from "@hooks/useOpenBottomSheet";
import { useAppStore } from "@hooks/useStores";
import { Box, Divider, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BridgeCard } from "./BridgeSettingsParts";
import { AccountLinkRow } from "./LinkAccount";

const DELETE_SHEET_ID = "delete-bridge";

export const BridgeHeader = observer(
  ({
    spaceId,
    bridge,
    link,
    onRemoved,
    onError,
  }: {
    spaceId: string;
    bridge: BridgeDetail;
    link?: MinecraftLink | null;
    onRemoved: () => void;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { openBottomSheet, closeBottomSheet } = useOpenBottomSheet();
    const [renaming, setRenaming] = useState(false);
    const [nameDraft, setNameDraft] = useState(bridge.name);

    const onUpdated = () => {
      onError(null);
      void queryClient.invalidateQueries({
        queryKey: ["space", spaceId, "bridge"],
      });
      void queryClient.invalidateQueries({ queryKey: ["me", "bridges"] });
    };

    const renameMutation = useMutation({
      mutationFn: (name: string) =>
        app.rest.patch(`/spaces/${spaceId}/bridge`, { name }),
      onSuccess: () => {
        onUpdated();
        setRenaming(false);
      },
      onError: (err: Error) => onError(err.message),
    });

    const archiveMutation = useMutation({
      mutationFn: (status: 0 | 1) =>
        app.rest.patch(`/spaces/${spaceId}/bridge`, { status }),
      onSuccess: onUpdated,
      onError: (err: Error) => onError(err.message),
    });

    const statusLabel = !bridge.hubConnected
      ? t("minecraftBridge.hubDisconnected")
      : bridge.onlineCount
        ? t("minecraftBridge.onlineCount", { count: bridge.onlineCount })
        : t("minecraftBridge.onlineNone");

    const trimmedDraft = nameDraft.trim();

    const startRenaming = () => {
      setNameDraft(bridge.name);
      setRenaming(true);
    };

    const openDelete = () =>
      openBottomSheet(
        DELETE_SHEET_ID,
        <DeleteBridgeSheet
          spaceId={spaceId}
          bridgeId={bridge.id}
          bridgeName={bridge.name}
          onClose={() => closeBottomSheet(DELETE_SHEET_ID)}
          onDeleted={onRemoved}
        />,
      );

    return (
      <BridgeCard>
        {renaming ? (
          <Box style={{ gap: 8 }}>
            <Typography level="body-sm" weight="bold">
              {t("minecraftBridge.bridgeName")}
            </Typography>
            <InputDefault
              fullWidth
              value={nameDraft}
              onChangeText={setNameDraft}
              placeholder={t("minecraftBridge.renamePlaceholder")}
              accessibilityLabel={t("minecraftBridge.bridgeName")}
            />
            <Typography level="body-xs" textColor="muted">
              {t("minecraftBridge.bridgeNameHint")}
            </Typography>
            <Box style={{ flexDirection: "row", gap: 8 }}>
              <Button
                size="sm"
                variant="soft"
                color="neutral"
                disabled={renameMutation.isPending}
                onPress={() => setRenaming(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button
                size="sm"
                disabled={
                  renameMutation.isPending ||
                  !trimmedDraft ||
                  trimmedDraft === bridge.name
                }
                onPress={() => renameMutation.mutate(trimmedDraft)}
              >
                {t("minecraftBridge.rename")}
              </Button>
            </Box>
          </Box>
        ) : (
          <Box style={{ gap: 8 }}>
            <Box style={{ gap: 2 }}>
              <Typography level="title-md" weight="bold">
                {bridge.name}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {statusLabel}
              </Typography>
            </Box>
            <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <Button
                size="sm"
                variant="soft"
                color="neutral"
                onPress={startRenaming}
              >
                {t("minecraftBridge.rename")}
              </Button>
              <Button
                size="sm"
                variant="soft"
                color="warning"
                disabled={archiveMutation.isPending}
                onPress={() =>
                  archiveMutation.mutate(bridge.status === 1 ? 0 : 1)
                }
              >
                {bridge.status === 1
                  ? t("minecraftBridge.restore")
                  : t("minecraftBridge.archive")}
              </Button>
              <Button
                size="sm"
                variant="soft"
                color="danger"
                onPress={openDelete}
              >
                {t("minecraftBridge.delete")}
              </Button>
            </Box>
          </Box>
        )}

        <Divider />

        <AccountLinkRow spaceId={spaceId} bridge={bridge} link={link} />
      </BridgeCard>
    );
  },
);
