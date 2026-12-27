import type {
  BridgeDetail,
  CreatedBridgeResult,
  MinecraftLink,
  PluginConfig,
} from "@app-types/bridge";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import {
  BridgeBansSection,
  BridgeMembersSection,
} from "@components/UserSettings/BridgeMembersSection";
import { useBridgeSheets } from "@components/UserSettings/MinecraftBridge/BridgePages";
import { BridgeHeader } from "@components/UserSettings/MinecraftBridge/BridgeHeader";
import {
  BridgeCard,
  ChecklistItem,
} from "@components/UserSettings/MinecraftBridge/BridgeSettingsParts";
import {
  FreshConfigCard,
  PluginSetupSection,
} from "@components/UserSettings/MinecraftBridge/PluginSetupSection";
import { ServerCard } from "@components/UserSettings/MinecraftBridge/ServerCard";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import { useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView } from "react-native";

type BridgeTab = "servers" | "players";

const knownServerIdsOf = (detail: BridgeDetail) =>
  [
    ...new Set([
      ...detail.servers.map((server) => server.serverId),
      ...detail.connectedServers,
      ...detail.discordBindings.map((binding) => binding.serverId),
      ...(detail.voiceBindings ?? []).map((binding) => binding.serverId),
    ]),
  ].filter(Boolean);

export const MinecraftBridgeSettings = observer(
  ({ spaceId }: { spaceId: string }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { openCreateBridge } = useBridgeSheets();
    const me = app.spaces.get(spaceId)?.members.me;
    const canCreate = !!me?.hasPermission("ManageSpace");
    const canManage = !!me?.hasMinecraftPermission("ManageMinecraftBridge");
    const canBan = !!me?.hasMinecraftPermission("BanMinecraftPlayers");
    const tabs: BridgeTab[] = canManage ? ["servers", "players"] : ["players"];
    const spaceBridgePath = `/spaces/${spaceId}/bridge`;

    const [selectedTab, setCurrentTab] = useState<BridgeTab>("servers");
    const currentTab = canManage ? selectedTab : "players";
    const [freshConfig, setFreshConfig] = useState<PluginConfig | null>(null);
    const [error, setError] = useState<string | null>(null);

    const linkQuery = useQuery({
      queryKey: ["me", "bridges", "link"],
      queryFn: () => app.rest.get<MinecraftLink | null>("/@me/bridges/link"),
    });

    const link = linkQuery.data;

    const bridgeQuery = useQuery({
      queryKey: ["space", spaceId, "bridge"],
      queryFn: async () => {
        try {
          return await app.rest.get<BridgeDetail>(spaceBridgePath);
        } catch {
          return null;
        }
      },
      refetchInterval: link ? false : 15_000,
    });

    const bridge = bridgeQuery.data ?? null;

    useEffect(() => {
      if (!bridge) setFreshConfig(null);
    }, [bridge]);

    const hasPluginConfig = !!freshConfig || (bridge?.tokens.length ?? 0) > 0;
    const hasDiscord = (bridge?.discordBindings.length ?? 0) > 0;
    const hasVoice = (bridge?.voiceBindings?.length ?? 0) > 0;
    const setupIncomplete = !hasPluginConfig || !link;

    const handleBridgeCreated = (created: CreatedBridgeResult) => {
      setError(null);
      setFreshConfig(created.pluginConfig);
      setCurrentTab("servers");
    };

    const openCreate = () => openCreateBridge(spaceId, handleBridgeCreated);

    const resetAfterBridgeDelete = () => {
      setError(null);
      setFreshConfig(null);
    };

    const goToServers = () => setCurrentTab("servers");

    return (
      <ScrollView
        contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Typography level="body-sm" textColor="muted">
          {t("minecraftBridge.intro")}
        </Typography>

        {error && (
          <Typography color="danger" level="body-sm">
            {error}
          </Typography>
        )}

        {!bridge ? (
          <BridgeCard>
            <Typography level="body-md">
              {t(
                canCreate
                  ? "minecraftBridge.getStartedHint"
                  : "minecraftBridge.noBridgesMember",
              )}
            </Typography>
            {canCreate && (
              <Button onPress={openCreate}>
                {t("minecraftBridge.create")}
              </Button>
            )}
          </BridgeCard>
        ) : (
          <>
            <BridgeHeader
              spaceId={spaceId}
              bridge={bridge}
              link={link}
              canManage={canManage}
              onRemoved={resetAfterBridgeDelete}
              onError={setError}
            />

            {canManage && setupIncomplete && (
              <BridgeCard style={{ gap: 8 }}>
                <Typography level="label-sm" weight="bold">
                  {t("minecraftBridge.checklist.title")}
                </Typography>
                <ChecklistItem
                  done={hasPluginConfig}
                  label={t("minecraftBridge.checklist.plugin")}
                  onPress={goToServers}
                />
                <ChecklistItem
                  done={hasDiscord}
                  label={t("minecraftBridge.checklist.discord")}
                  onPress={goToServers}
                />
                <ChecklistItem
                  done={hasVoice}
                  label={t("minecraftBridge.checklist.voice")}
                  onPress={goToServers}
                />
                <ChecklistItem
                  done={!!link}
                  label={t("minecraftBridge.checklist.link")}
                />
              </BridgeCard>
            )}

            {canManage && freshConfig && (
              <FreshConfigCard bridgeId={bridge.id} config={freshConfig} />
            )}

            {tabs.length > 1 && (
              <Paper
                style={{
                  padding: 8,
                  borderRadius: 12,
                  flexDirection: "row",
                  gap: 6,
                }}
                elevation={app.settings?.preferEmbossed ? 3 : 0}
              >
                {tabs.map((tab) => (
                  <Button
                    key={tab}
                    size="sm"
                    variant={currentTab === tab ? "soft" : "plain"}
                    onPress={() => setCurrentTab(tab)}
                  >
                    {t(`minecraftBridge.tabs.${tab}`)}
                  </Button>
                ))}
              </Paper>
            )}

            {currentTab === "servers" && (
              <Box style={{ gap: 12 }}>
                <Typography level="label-sm" weight="bold">
                  {t("minecraftBridge.servers")}
                </Typography>
                {knownServerIdsOf(bridge).length === 0 ? (
                  <Typography level="body-sm" textColor="muted">
                    {t("minecraftBridge.none")}
                  </Typography>
                ) : (
                  knownServerIdsOf(bridge).map((serverId) => (
                    <ServerCard
                      key={serverId}
                      spaceId={spaceId}
                      detail={bridge}
                      serverId={serverId}
                      onError={setError}
                    />
                  ))
                )}
                <PluginSetupSection
                  spaceId={spaceId}
                  detail={bridge}
                  onConfig={setFreshConfig}
                  onError={setError}
                />
              </Box>
            )}

            {currentTab === "players" && (
              <Box style={{ gap: 12 }}>
                <BridgeCard>
                  <BridgeMembersSection
                    spaceId={spaceId}
                    bridgeId={bridge.id}
                    canBan={canBan}
                  />
                </BridgeCard>
                {canBan && (
                  <BridgeCard>
                    <BridgeBansSection spaceId={spaceId} bridgeId={bridge.id} />
                  </BridgeCard>
                )}
              </Box>
            )}
          </>
        )}
      </ScrollView>
    );
  },
);
