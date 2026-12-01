import { type BridgeDetail, isDiscordSnowflake } from "@app-types/bridge";
import { Button } from "@components/Button";
import { BottomSheet } from "@components/Keyboard";
import { useAppStore } from "@hooks/useStores";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking } from "react-native";

export type DiscordBinding = BridgeDetail["discordBindings"][number];

interface DiscordStatus {
  botInviteUrl: string | null;
}

export const DiscordBindingSheet = observer(
  ({
    spaceId,
    serverId,
    serverName,
    binding,
    onClose,
  }: {
    spaceId: string;
    serverId: string;
    serverName: string;
    binding?: DiscordBinding;
    onClose: () => void;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const [guildId, setGuildId] = useState(binding?.guildId ?? "");
    const [channelId, setChannelId] = useState(binding?.channelId ?? "");
    const [error, setError] = useState<string | null>(null);

    const discordStatusQuery = useQuery({
      queryKey: ["me", "bridges", "discord", "status"],
      queryFn: () => app.rest.get<DiscordStatus>("/@me/bridges/discord/status"),
    });

    const botInviteUrl = discordStatusQuery.data?.botInviteUrl;

    const bindMutation = useMutation({
      mutationFn: () =>
        app.rest.put(`/spaces/${spaceId}/bridge/discord`, {
          serverId,
          guildId: guildId.trim(),
          channelId: channelId.trim(),
        }),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        onClose();
      },
      onError: (err: Error) => setError(err.message),
    });

    const save = () => {
      if (!isDiscordSnowflake(guildId) || !isDiscordSnowflake(channelId)) {
        setError(t("minecraftBridge.discordInvalidId"));
        return;
      }
      setError(null);
      bindMutation.mutate();
    };

    return (
      <BottomSheet
        embedded
        open
        onClose={onClose}
        title={t("minecraftBridge.discordModalTitle", { server: serverName })}
        elevation={app.settings?.preferEmbossed ? 4 : 2}
      >
        <Typography level="body-sm" textColor="muted">
          {t("minecraftBridge.discordBindHint")}
        </Typography>

        <Box style={{ gap: 4 }}>
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordHowToStep1")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordHowToStep2")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordHowToStep3")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordHowToStep4")}
          </Typography>
          {!!botInviteUrl && (
            <Box style={{ flexDirection: "row", paddingTop: 8 }}>
              <Button
                size="sm"
                variant="soft"
                onPress={() => void Linking.openURL(botInviteUrl)}
              >
                {t("minecraftBridge.discordInviteBot")}
              </Button>
            </Box>
          )}
        </Box>

        {error && (
          <Typography color="danger" level="body-sm">
            {error}
          </Typography>
        )}

        <Box style={{ gap: 4 }}>
          <Typography level="body-xs" weight="bold">
            {t("minecraftBridge.guildId")}
          </Typography>
          <InputDefault
            fullWidth
            placeholder={t("minecraftBridge.guildIdPlaceholder")}
            value={guildId}
            onChangeText={(value) => setGuildId(value.replace(/\s/g, ""))}
            autoCapitalize="none"
            keyboardType="number-pad"
          />
        </Box>

        <Box style={{ gap: 4 }}>
          <Typography level="body-xs" weight="bold">
            {t("minecraftBridge.channelId")}
          </Typography>
          <InputDefault
            fullWidth
            placeholder={t("minecraftBridge.channelIdPlaceholder")}
            value={channelId}
            onChangeText={(value) => setChannelId(value.replace(/\s/g, ""))}
            autoCapitalize="none"
            keyboardType="number-pad"
          />
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.discordBotPermissions")}
          </Typography>
        </Box>

        <Box style={{ flexDirection: "row", gap: 8 }}>
          <Button
            variant="plain"
            onPress={onClose}
            disabled={bindMutation.isPending}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            disabled={
              bindMutation.isPending || !guildId.trim() || !channelId.trim()
            }
            onPress={save}
          >
            {bindMutation.isPending
              ? t("minecraftBridge.saving")
              : binding
                ? t("minecraftBridge.updateBinding")
                : t("minecraftBridge.saveBinding")}
          </Button>
        </Box>
      </BottomSheet>
    );
  },
);
