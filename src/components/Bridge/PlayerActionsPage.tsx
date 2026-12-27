import { MinecraftAvatar } from "@components/Minecraft/MinecraftAvatar";
import { usePlayerInventoryPage } from "@components/Minecraft/inventory/InventoryPage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { BridgeOnlinePlayer } from "@stores/BridgeChat.store";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import {
  CopyIcon,
  DoorOpenIcon,
  GavelIcon,
  BackpackIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type PlayerModerationAction,
  usePlayerModerationPage,
} from "./PlayerModerationPage";

const COPIED_RESET_MS = 1500;
const ENTITY_AVATAR_SIZE = 40;

export interface PlayerActionsTarget {
  player: BridgeOnlinePlayer;
  bridgeId: string;
  spaceId?: string;
  isKickSupported: boolean;
  lastSeenAt?: string;
}

const PlayerActionsPage = observer(
  ({ player, bridgeId, spaceId, isKickSupported }: PlayerActionsTarget) => {
    const app = useAppStore();
    const { t } = useTranslation("settings");
    const openInventory = usePlayerInventoryPage();
    const openModeration = usePlayerModerationPage();
    const [copied, setCopied] = useState<"name" | "uuid" | null>(null);
    const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
      () => () => {
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      },
      [],
    );

    const copy = async (value: string, kind: "name" | "uuid") => {
      await Clipboard.setStringAsync(value);
      setCopied(kind);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(
        () => setCopied(null),
        COPIED_RESET_MS,
      );
    };

    const moderate = (action: PlayerModerationAction) => {
      if (!spaceId) return;
      openModeration({
        spaceId,
        bridgeId,
        action,
        minecraftUuid: player.uuid,
        minecraftName: player.name,
      });
    };

    const me = spaceId ? app.spaces.get(spaceId)?.members.me : null;
    const linkedUserId = player.linkedUser?.id;
    const canViewInventory = !!me?.hasMinecraftPermission(
      "ManageMinecraftInventories",
    );
    const canKick =
      isKickSupported &&
      !!me?.canActOnMinecraftPlayer("KickMinecraftPlayers", linkedUserId);
    const canBan = !!me?.canActOnMinecraftPlayer(
      "BanMinecraftPlayers",
      linkedUserId,
    );

    return (
      <SheetPage>
        <SheetSections>
          <SheetSection>
            <SheetRow
              label={
                copied === "name"
                  ? t("minecraftBridge.copied")
                  : t("minecraftBridge.copyName")
              }
              icon={CopyIcon}
              onPress={() => void copy(player.name, "name")}
            />
            <SheetRow
              label={
                copied === "uuid"
                  ? t("minecraftBridge.copied")
                  : t("minecraftBridge.copyUuid")
              }
              description={player.uuid}
              icon={CopyIcon}
              onPress={() => void copy(player.uuid, "uuid")}
            />
          </SheetSection>
          {canViewInventory && spaceId ? (
            <SheetSection>
              <SheetRow
                label={t("minecraftBridge.inventoryView")}
                icon={BackpackIcon}
                caret
                onPress={() =>
                  openInventory({
                    bridgeId,
                    spaceId,
                    minecraftUuid: player.uuid,
                    minecraftName: player.name,
                  })
                }
              />
            </SheetSection>
          ) : null}
          {canKick || canBan ? (
            <SheetSection>
              {canKick ? (
                <SheetRow
                  label={t("minecraftBridge.kickFromServer")}
                  icon={DoorOpenIcon}
                  warning
                  onPress={() => moderate("kick")}
                />
              ) : null}
              {canBan ? (
                <SheetRow
                  label={t("minecraftBridge.ban")}
                  icon={GavelIcon}
                  danger
                  onPress={() => moderate("ban")}
                />
              ) : null}
            </SheetSection>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);

const PlayerEntityAvatar = observer(
  ({ player }: { player: BridgeOnlinePlayer }) => {
    const app = useAppStore();
    const linkedUser =
      player.linkedUser?.id != null
        ? app.users.get(player.linkedUser.id)
        : null;

    return linkedUser ? (
      <UserAvatar user={linkedUser} size={ENTITY_AVATAR_SIZE} />
    ) : (
      <MinecraftAvatar
        uuid={player.uuid}
        name={player.name}
        size={ENTITY_AVATAR_SIZE}
      />
    );
  },
);

export function usePlayerActionsPage() {
  const { stack } = useSheetPage();
  const { t } = useTranslation("settings");

  return useCallback(
    (target: PlayerActionsTarget) => {
      const { player, lastSeenAt } = target;
      const detail = player.linkedUser
        ? t("minecraftBridge.linkedMutualzz", {
            name: player.linkedUser.globalName || player.linkedUser.username,
          })
        : lastSeenAt
          ? t("minecraftBridge.playersLastSeen", {
              time: new Date(lastSeenAt).toLocaleString(),
            })
          : undefined;

      stack(<PlayerActionsPage {...target} />, {
        key: `bridge-player-${player.uuid}`,
        header: "entity",
        entity: {
          avatar: <PlayerEntityAvatar player={player} />,
          name: player.name,
          detail,
        },
      });
    },
    [stack, t],
  );
}
