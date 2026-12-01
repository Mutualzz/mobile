import type { BridgeDetail } from "@app-types/bridge";
import { Button } from "@components/Button";
import { useOpenBottomSheet } from "@hooks/useOpenBottomSheet";
import { useAppStore } from "@hooks/useStores";
import { minecraftServerLabel } from "@mutualzz/client";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { BridgeCard } from "./BridgeSettingsParts";
import {
  DiscordBindingSheet,
  type DiscordBinding,
} from "./DiscordBindingSheet";
import { RemoveServerSheet } from "./RemoveServerSheet";
import { ServerSettingsSection } from "./ServerSettingsSection";
import { VoiceBindingSheet, type VoiceBinding } from "./VoiceBindingSheet";

const DISCORD_SHEET_ID = "bridge-discord-binding";
const VOICE_SHEET_ID = "bridge-voice-binding";
const REMOVE_SHEET_ID = "bridge-remove-server";

const formatLastSeen = (iso?: string | null) => {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return null;
  }
};

const ServerCardRow = ({
  label,
  children,
  action,
}: {
  label: string;
  children: ReactNode;
  action: ReactNode;
}) => (
  <Box style={{ gap: 6 }}>
    <Box
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <Typography level="body-sm" weight="bold">
        {label}
      </Typography>
      <Box style={{ flexDirection: "row", gap: 6 }}>{action}</Box>
    </Box>
    <Box style={{ gap: 4 }}>{children}</Box>
  </Box>
);

export const ServerCard = observer(
  ({
    spaceId,
    detail,
    serverId,
    onError,
  }: {
    spaceId: string;
    detail: BridgeDetail;
    serverId: string;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { openBottomSheet, closeBottomSheet } = useOpenBottomSheet();

    const server = detail.servers.find(
      (knownServer) => knownServer.serverId === serverId,
    );
    const serverName = minecraftServerLabel(server ?? { serverId });
    const online = detail.connectedServers.includes(serverId);
    const lastSeen = formatLastSeen(server?.lastSeenAt);
    const discordBinding = detail.discordBindings.find(
      (binding) => binding.serverId === serverId,
    );
    const voiceBindings = (detail.voiceBindings ?? []).filter(
      (binding) => binding.serverId === serverId,
    );

    const [renaming, setRenaming] = useState(false);
    const [nameDraft, setNameDraft] = useState(serverName);

    const refreshBridge = () => {
      onError(null);
      void queryClient.invalidateQueries({
        queryKey: ["space", spaceId, "bridge"],
      });
    };

    const renameMutation = useMutation({
      mutationFn: (displayName: string) =>
        app.rest.patch(
          `/spaces/${spaceId}/bridge/servers/${encodeURIComponent(serverId)}`,
          { displayName },
        ),
      onSuccess: () => {
        refreshBridge();
        void queryClient.invalidateQueries({
          queryKey: ["me", "bridges", detail.id],
        });
        setRenaming(false);
      },
      onError: (err: Error) => onError(err.message),
    });

    const unbindDiscordMutation = useMutation({
      mutationFn: (bindingId: string) =>
        app.rest.delete(`/spaces/${spaceId}/bridge/discord/${bindingId}`),
      onSuccess: refreshBridge,
      onError: (err: Error) => onError(err.message),
    });

    const unbindVoiceMutation = useMutation({
      mutationFn: (bindingId: string) =>
        app.rest.delete(`/spaces/${spaceId}/bridge/voice/${bindingId}`),
      onSuccess: refreshBridge,
      onError: (err: Error) => onError(err.message),
    });

    const openDiscordSheet = (binding?: DiscordBinding) =>
      openBottomSheet(
        DISCORD_SHEET_ID,
        <DiscordBindingSheet
          spaceId={spaceId}
          serverId={serverId}
          serverName={serverName}
          binding={binding}
          onClose={() => closeBottomSheet(DISCORD_SHEET_ID)}
        />,
      );

    const openVoiceSheet = (binding?: VoiceBinding) =>
      openBottomSheet(
        VOICE_SHEET_ID,
        <VoiceBindingSheet
          spaceId={spaceId}
          serverId={serverId}
          serverName={serverName}
          binding={binding}
          onClose={() => closeBottomSheet(VOICE_SHEET_ID)}
        />,
      );

    const openRemoveSheet = () =>
      openBottomSheet(
        REMOVE_SHEET_ID,
        <RemoveServerSheet
          bridgeId={detail.id}
          serverId={serverId}
          serverName={serverName}
          ownToken={server?.ownToken ?? false}
          onClose={() => closeBottomSheet(REMOVE_SHEET_ID)}
        />,
      );

    const startRenaming = () => {
      setNameDraft(serverName);
      setRenaming(true);
    };

    const trimmedDraft = nameDraft.trim();

    return (
      <BridgeCard style={{ gap: 14 }}>
        {renaming ? (
          <Box style={{ gap: 8 }}>
            <Typography level="body-sm" weight="bold">
              {t("minecraftBridge.serverDisplayName")}
            </Typography>
            <InputDefault
              fullWidth
              value={nameDraft}
              onChangeText={setNameDraft}
              maxLength={64}
              placeholder={t("minecraftBridge.serverDisplayNamePlaceholder")}
              accessibilityLabel={t("minecraftBridge.serverDisplayName")}
            />
            <Typography level="body-xs" textColor="muted">
              {t("minecraftBridge.serverDisplayNameHint")}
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
                  trimmedDraft === serverName
                }
                onPress={() => renameMutation.mutate(trimmedDraft)}
              >
                {renameMutation.isPending
                  ? t("minecraftBridge.savingServerName")
                  : t("minecraftBridge.saveServerName")}
              </Button>
            </Box>
          </Box>
        ) : (
          <Box
            style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}
          >
            <Box style={{ flex: 1, gap: 2, minWidth: 0 }}>
              <Typography level="body-md" weight="bold">
                {serverName}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t("minecraftBridge.serverIdLabel", { id: serverId })}
                {" · "}
                {online
                  ? t("minecraftBridge.serverOnline")
                  : lastSeen
                    ? t("minecraftBridge.lastSeen", { when: lastSeen })
                    : t("minecraftBridge.lastSeenNever")}
              </Typography>
            </Box>
            <Box style={{ flexDirection: "row", gap: 6 }}>
              {server && (
                <Button
                  size="sm"
                  variant="soft"
                  color="neutral"
                  onPress={startRenaming}
                >
                  {t("minecraftBridge.rename")}
                </Button>
              )}
              <Button
                size="sm"
                variant="soft"
                color="danger"
                onPress={openRemoveSheet}
              >
                {t("minecraftBridge.removeServer")}
              </Button>
            </Box>
          </Box>
        )}

        <ServerCardRow
          label={t("minecraftBridge.discordBindTitle")}
          action={
            <>
              <Button
                size="sm"
                variant="soft"
                onPress={() => openDiscordSheet(discordBinding)}
              >
                {discordBinding
                  ? t("minecraftBridge.change")
                  : t("minecraftBridge.connect")}
              </Button>
              {discordBinding && (
                <Button
                  size="sm"
                  variant="soft"
                  color="danger"
                  disabled={unbindDiscordMutation.isPending}
                  onPress={() =>
                    unbindDiscordMutation.mutate(discordBinding.id)
                  }
                >
                  {t("minecraftBridge.unbind")}
                </Button>
              )}
            </>
          }
        >
          {discordBinding ? (
            <>
              <Typography level="body-sm">
                {discordBinding.channelName
                  ? `#${discordBinding.channelName}`
                  : discordBinding.channelId}
                {discordBinding.guildName && (
                  <Typography level="body-sm" textColor="muted">
                    {` · ${discordBinding.guildName}`}
                  </Typography>
                )}
              </Typography>
              {!discordBinding.hasWebhook && (
                <Typography level="body-xs" color="warning">
                  {t("minecraftBridge.discordWebhookPending")}
                </Typography>
              )}
            </>
          ) : (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.notConnected")}
            </Typography>
          )}
        </ServerCardRow>

        <ServerCardRow
          label={t("minecraftBridge.voiceBindTitle")}
          action={
            <Button size="sm" variant="soft" onPress={() => openVoiceSheet()}>
              {voiceBindings.length > 0
                ? t("minecraftBridge.addVoiceRoom")
                : t("minecraftBridge.connect")}
            </Button>
          }
        >
          {voiceBindings.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.notConnected")}
            </Typography>
          ) : (
            voiceBindings.map((binding) => {
              const voiceSpace = app.spaces.get(binding.spaceId);
              const voiceChannel = app.channels.get(binding.channelId);
              return (
                <Box
                  key={binding.id}
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                >
                  <Typography level="body-sm" style={{ flex: 1, minWidth: 0 }}>
                    {binding.name !== "default" && `${binding.name} → `}#
                    {voiceChannel?.name ?? binding.channelId}
                    <Typography level="body-sm" textColor="muted">
                      {` · ${voiceSpace?.name ?? binding.spaceId}`}
                    </Typography>
                  </Typography>
                  <Button
                    size="sm"
                    variant="plain"
                    onPress={() => openVoiceSheet(binding)}
                  >
                    {t("minecraftBridge.change")}
                  </Button>
                  <Button
                    size="sm"
                    variant="plain"
                    color="danger"
                    disabled={unbindVoiceMutation.isPending}
                    onPress={() => unbindVoiceMutation.mutate(binding.id)}
                  >
                    {t("minecraftBridge.unbind")}
                  </Button>
                </Box>
              );
            })
          )}
        </ServerCardRow>

        {server?.settings && (
          <ServerSettingsSection
            spaceId={spaceId}
            bridgeId={detail.id}
            serverId={serverId}
            settings={server.settings}
            online={online}
            onError={onError}
          />
        )}
      </BridgeCard>
    );
  },
);
