import type { BridgeSummary } from "@app-types/bridge";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useBridgeListSync } from "@hooks/useBridgeListSync";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { CaretDownIcon, CaretUpIcon, CubeIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard } from "react-native";
import { SidebarNavRow } from "./SidebarNavRow";

const VISIBLE_BRIDGE_COUNT = 3;

export const SpaceBridgeRows = observer(({ space }: { space: Space }) => {
  const { t } = useTranslation("settings");
  const { t: tSpace } = useTranslation("space");
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const { bridgeId: activeBridgeId } = useLocalSearchParams<{
    bridgeId?: string;
  }>();
  const [expanded, setExpanded] = useState(false);

  const bridgesQuery = useBridgeListSync();

  const bridges = (bridgesQuery.data ?? []).filter(
    (bridge) => bridge.spaceId === space.id,
  );
  if (bridges.length === 0) return null;

  const hiddenCount = Math.max(0, bridges.length - VISIBLE_BRIDGE_COUNT);
  const shownBridges = expanded
    ? bridges
    : bridges.filter(
        (bridge, index) =>
          index < VISIBLE_BRIDGE_COUNT || activeBridgeId === bridge.id,
      );

  const openBridge = (bridge: BridgeSummary) => {
    Keyboard.dismiss();
    app.spaces.setActive(space.id);
    app.setSpacesDrawerOpen(false);
    app.setDMDrawerOpen(false);
    navigate(`/spaces/bridges/${bridge.id}`);
  };

  return (
    <>
      {shownBridges.map((bridge) => {
        const active = activeBridgeId === bridge.id;
        const stored = app.bridgeChat.playersByBridge.get(bridge.id);
        const onlineCount =
          stored !== undefined ? stored.length : (bridge.onlineCount ?? 0);
        const unread =
          app.bridgeChat.unreadFor(bridge.id)?.unread ?? Boolean(bridge.unread);

        return (
          <SidebarNavRow
            key={bridge.id}
            icon={CubeIcon}
            iconWeight={active ? "fill" : "regular"}
            label={bridge.name}
            active={active}
            unread={unread}
            dimmed={!bridge.hubConnected}
            trailing={
              bridge.hubConnected && onlineCount > 0 ? (
                <Typography
                  level="label-xs"
                  textColor="muted"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {onlineCount}
                </Typography>
              ) : null
            }
            accessibilityHint={
              !bridge.hubConnected
                ? t("minecraftBridge.hubDisconnected")
                : onlineCount === 0
                  ? t("minecraftBridge.onlineNone")
                  : t("minecraftBridge.onlineCount", { count: onlineCount })
            }
            onPress={() => openBridge(bridge)}
          />
        );
      })}
      {hiddenCount > 0 && (
        <SidebarNavRow
          icon={expanded ? CaretUpIcon : CaretDownIcon}
          iconWeight="bold"
          label={
            expanded
              ? tSpace("sidebar.showFewerBridges")
              : tSpace("sidebar.showMoreBridges", { count: hiddenCount })
          }
          active={false}
          onPress={() => setExpanded((value) => !value)}
        />
      )}
    </>
  );
});
