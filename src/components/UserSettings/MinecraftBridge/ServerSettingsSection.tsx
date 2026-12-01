import type { BridgeDetail, BridgeServerSettings } from "@app-types/bridge";
import { Button } from "@components/Button";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Box, Divider, InputDefault, Typography } from "@mutualzz/ui-native";
import { bridgeBanCommand } from "@mutualzz/validators";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

type SettingsPatch = Partial<BridgeServerSettings>;

const commandError = (command: string) => {
  const result = bridgeBanCommand.safeParse(command);
  return result.success ? null : (result.error.issues[0]?.message ?? null);
};

const CommandField = ({
  label,
  hint,
  value,
  savedValue,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  savedValue: string;
  onChange: (value: string) => void;
}) => {
  const error = value !== savedValue ? commandError(value) : null;
  return (
    <Box style={{ gap: 4 }}>
      <Typography level="body-sm" weight="bold">
        {label}
      </Typography>
      {hint && (
        <Typography level="body-xs" textColor="muted">
          {hint}
        </Typography>
      )}
      <InputDefault
        fullWidth
        value={value}
        onChangeText={onChange}
        maxLength={200}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={label}
      />
      {error && (
        <Typography level="body-xs" color="danger">
          {error}
        </Typography>
      )}
    </Box>
  );
};

export const ServerSettingsSection = observer(
  ({
    spaceId,
    bridgeId,
    serverId,
    settings,
    online,
    onError,
  }: {
    spaceId: string;
    bridgeId: string;
    serverId: string;
    settings: BridgeServerSettings;
    online: boolean;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const queryClient = useQueryClient();

    const [banDraft, setBanDraft] = useState(settings.banCommand);
    const [unbanDraft, setUnbanDraft] = useState(settings.unbanCommand);

    useEffect(() => {
      setBanDraft(settings.banCommand);
      setUnbanDraft(settings.unbanCommand);
    }, [settings.banCommand, settings.unbanCommand]);

    const settingsMutation = useMutation({
      mutationFn: async (patch: SettingsPatch) => {
        const ack = await app.gateway.updateBridgeServerSettings(
          bridgeId,
          serverId,
          patch,
        );
        if (!ack.ok) throw new Error(ack.message ?? "Something went wrong");
        return ack.settings;
      },
      onSuccess: (nextSettings) => {
        onError(null);
        queryClient.setQueryData<BridgeDetail>(
          ["space", spaceId, "bridge"],
          (detail) =>
            detail && {
              ...detail,
              servers: detail.servers.map((server) =>
                server.serverId === serverId
                  ? { ...server, settings: nextSettings }
                  : server,
              ),
            },
        );
      },
      onError: (err: Error) => onError(err.message),
    });

    const pendingPatch = settingsMutation.isPending
      ? settingsMutation.variables
      : undefined;
    const shown: BridgeServerSettings = { ...settings, ...pendingPatch };

    const commandsValid =
      commandError(banDraft) === null && commandError(unbanDraft) === null;
    const commandsChanged =
      banDraft.trim() !== settings.banCommand ||
      unbanDraft.trim() !== settings.unbanCommand;

    return (
      <Box style={{ gap: 12 }}>
        <Typography level="body-sm" weight="bold">
          {t("minecraftBridge.serverSettingsTitle")}
        </Typography>
        {!online && (
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.serverSettingsOffline")}
          </Typography>
        )}
        <SettingsToggleRow
          title={t("minecraftBridge.inventorySyncTitle")}
          description={t("minecraftBridge.inventorySyncHint")}
          checked={shown.inventorySync}
          disabled={settingsMutation.isPending}
          onChange={(inventorySync) =>
            settingsMutation.mutate({ inventorySync })
          }
        />
        <Divider lineColor="muted" />
        <SettingsToggleRow
          title={t("minecraftBridge.remoteModerationTitle")}
          description={t("minecraftBridge.remoteModerationHint")}
          checked={shown.remoteModeration}
          disabled={settingsMutation.isPending}
          onChange={(remoteModeration) =>
            settingsMutation.mutate({ remoteModeration })
          }
        />
        {shown.remoteModeration && (
          <Box style={{ gap: 10 }}>
            <CommandField
              label={t("minecraftBridge.banCommandLabel")}
              hint={t("minecraftBridge.banCommandHint")}
              value={banDraft}
              savedValue={settings.banCommand}
              onChange={setBanDraft}
            />
            <CommandField
              label={t("minecraftBridge.unbanCommandLabel")}
              value={unbanDraft}
              savedValue={settings.unbanCommand}
              onChange={setUnbanDraft}
            />
            <Box style={{ flexDirection: "row", justifyContent: "flex-end" }}>
              <Button
                size="sm"
                disabled={
                  settingsMutation.isPending ||
                  !commandsChanged ||
                  !commandsValid
                }
                onPress={() =>
                  settingsMutation.mutate({
                    banCommand: banDraft.trim(),
                    unbanCommand: unbanDraft.trim(),
                  })
                }
              >
                {settingsMutation.isPending
                  ? t("minecraftBridge.savingCommands")
                  : t("minecraftBridge.saveCommands")}
              </Button>
            </Box>
          </Box>
        )}
        <Divider lineColor="muted" />
        <SettingsToggleRow
          title={t("minecraftBridge.remoteInventoryEditTitle")}
          description={t("minecraftBridge.remoteInventoryEditHint")}
          checked={shown.remoteInventoryEdit}
          disabled={settingsMutation.isPending}
          onChange={(remoteInventoryEdit) =>
            settingsMutation.mutate({ remoteInventoryEdit })
          }
        />
      </Box>
    );
  },
);
