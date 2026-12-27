import { Button } from "@components/Button";
import { LinkAccountPage } from "@components/UserSettings/MinecraftBridge/BridgePages";
import {
  useBridgeDetail,
  useBridgeServerLabel,
  useInventoryEdits,
  useMyBridgeInventory,
  usePlayerBridgeInventory,
} from "@hooks/useBridgeInventory";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  type BridgeInventory,
  inventoryQueryKey,
  knownPlayersQueryKey,
} from "@mutualzz/client";
import { Box, CircularProgress, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ServerEditing } from "./inventoryEditing";
import { ServerInventory } from "./ServerInventory";

const InventoryPageLayout = ({
  inventories,
  isLoading,
  live,
  emptyMessage,
  emptyAction,
  actions,
  labelFor,
  editingFor,
}: {
  inventories: BridgeInventory[];
  isLoading: boolean;
  live: boolean;
  emptyMessage: string | null;
  emptyAction?: ReactNode;
  actions?: ReactNode;
  labelFor: (serverId: string) => string;
  editingFor?: (serverId: string) => ServerEditing | undefined;
}) => (
  <SheetPage>
    <Box style={{ gap: 16 }}>
      {actions}
      {isLoading ? (
        <Box style={{ alignItems: "center", paddingVertical: 24 }}>
          <CircularProgress size="sm" />
        </Box>
      ) : emptyMessage ? (
        <Typography level="body-sm" textColor="muted">
          {emptyMessage}
        </Typography>
      ) : null}
      {!isLoading && emptyAction}
      {inventories.map((snapshot) => (
        <ServerInventory
          key={snapshot.serverId}
          snapshot={snapshot}
          live={live}
          serverLabel={labelFor(snapshot.serverId)}
          editing={editingFor?.(snapshot.serverId)}
        />
      ))}
    </Box>
  </SheetPage>
);

const MyInventoryPage = observer(({ bridgeId }: { bridgeId: string }) => {
  const { t } = useTranslation("settings");
  const { link, inventories, isLoading, live } = useMyBridgeInventory(bridgeId);
  const labelFor = useBridgeServerLabel(bridgeId);
  const { setTitle, stack } = useSheetPage();
  const { data: bridge } = useBridgeDetail(bridgeId);
  const spaceId = bridge?.spaceId;
  const minecraftName = link?.minecraftName ?? "";

  useEffect(() => {
    setTitle(
      minecraftName
        ? t("minecraftBridge.inventoryTitle", { name: minecraftName })
        : t("minecraftBridge.inventoryButton"),
    );
  }, [setTitle, t, minecraftName]);

  const openLinkAccount = (linkSpaceId: string) =>
    stack(<LinkAccountPage spaceId={linkSpaceId} bridgeId={bridgeId} />, {
      key: "bridge-link-account",
      title: t("minecraftBridge.linkTitle"),
    });

  const emptyMessage = !link
    ? t("minecraftBridge.inventoryNotLinked")
    : inventories.length === 0
      ? t("minecraftBridge.inventoryEmpty")
      : null;

  return (
    <InventoryPageLayout
      inventories={inventories}
      isLoading={isLoading}
      live={live}
      emptyMessage={emptyMessage}
      emptyAction={
        !link &&
        spaceId && (
          <Box style={{ alignItems: "flex-start", gap: 8 }}>
            <Button
              size="sm"
              disabled={!bridge?.hubConnected}
              onPress={() => openLinkAccount(spaceId)}
            >
              {t("minecraftBridge.linkAccount")}
            </Button>
            {!bridge?.hubConnected && (
              <Typography level="body-xs" textColor="muted">
                {t("minecraftBridge.hubDisconnected")}
              </Typography>
            )}
          </Box>
        )
      }
      labelFor={labelFor}
    />
  );
});

const PlayerInventoryPage = observer(
  ({
    bridgeId,
    spaceId,
    minecraftUuid,
    minecraftName,
  }: {
    bridgeId: string;
    spaceId: string;
    minecraftUuid: string;
    minecraftName: string;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const page = useSheetPage();
    const [confirming, setConfirming] = useState(false);
    const { inventories, isLoading, live } = usePlayerBridgeInventory(
      bridgeId,
      spaceId,
      minecraftUuid,
    );
    const labelFor = useBridgeServerLabel(bridgeId);
    const editsState = useInventoryEdits(bridgeId, minecraftUuid);

    const editingFor = (serverId: string): ServerEditing | undefined =>
      editsState.editableServers.includes(serverId)
        ? {
            edits: editsState.edits.filter(
              (edit) => edit.serverId === serverId,
            ),
            recentResults: editsState.recentResults.filter(
              (edit) => edit.serverId === serverId,
            ),
            send: (op) =>
              app.gateway.editInventory(bridgeId, minecraftUuid, serverId, op),
            cancel: (editId) =>
              app.gateway.cancelInventoryEdit(bridgeId, editId),
          }
        : undefined;

    const { mutate: deleteSnapshot, isPending } = useMutation({
      mutationFn: () =>
        app.rest.delete(
          `/spaces/${spaceId}/bridge/inventories/${minecraftUuid}`,
        ),
      onSuccess: () => {
        queryClient.removeQueries({
          queryKey: inventoryQueryKey(bridgeId, minecraftUuid),
        });
        void queryClient.invalidateQueries({
          queryKey: knownPlayersQueryKey(bridgeId),
        });
        void page.close();
      },
    });

    return (
      <InventoryPageLayout
        inventories={inventories}
        isLoading={isLoading}
        live={live}
        emptyMessage={
          inventories.length === 0
            ? t("minecraftBridge.inventoryEmptyPlayer", { name: minecraftName })
            : null
        }
        labelFor={labelFor}
        editingFor={editingFor}
        actions={
          !live &&
          inventories.length > 0 && (
            <Box style={{ alignItems: "flex-start" }}>
              <Button
                size="sm"
                variant={confirming ? "solid" : "soft"}
                color="danger"
                disabled={isPending}
                onPress={() =>
                  confirming ? deleteSnapshot() : setConfirming(true)
                }
              >
                {confirming
                  ? t("minecraftBridge.inventoryDeleteConfirmTap")
                  : t("minecraftBridge.inventoryDelete")}
              </Button>
            </Box>
          )
        }
      />
    );
  },
);

export function useMyInventorySheet() {
  const { show } = useSheet();
  const { t } = useTranslation("settings");

  return useCallback(
    (bridgeId: string) =>
      show(<MyInventoryPage bridgeId={bridgeId} />, {
        key: `bridge-inventory-${bridgeId}`,
        title: t("minecraftBridge.inventoryButton"),
        size: "tall",
      }),
    [show, t],
  );
}

export function usePlayerInventoryPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("settings");

  return useCallback(
    (target: {
      bridgeId: string;
      spaceId: string;
      minecraftUuid: string;
      minecraftName: string;
    }) =>
      push(<PlayerInventoryPage {...target} />, {
        key: `bridge-inventory-${target.bridgeId}-${target.minecraftUuid}`,
        title: t("minecraftBridge.inventoryTitle", {
          name: target.minecraftName,
        }),
        size: "tall",
      }),
    [push, t],
  );
}
