import { type BridgeDetail, sanitizeServerId } from "@app-types/bridge";
import { Button } from "@components/Button";
import { BottomSheet } from "@components/Keyboard";
import { useAppStore } from "@hooks/useStores";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export type VoiceBinding = BridgeDetail["voiceBindings"][number];

const DEFAULT_VOICE_ROOM = "default";

export const VoiceBindingSheet = observer(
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
    binding?: VoiceBinding;
    onClose: () => void;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const [roomName, setRoomName] = useState(
      binding?.name ?? DEFAULT_VOICE_ROOM,
    );
    const [voiceSpaceId, setVoiceSpaceId] = useState(binding?.spaceId ?? "");
    const [voiceChannelId, setVoiceChannelId] = useState(
      binding?.channelId ?? "",
    );
    const [error, setError] = useState<string | null>(null);

    const bindMutation = useMutation({
      mutationFn: () =>
        app.rest.put(`/spaces/${spaceId}/bridge/voice`, {
          serverId,
          name: roomName.trim() || DEFAULT_VOICE_ROOM,
          spaceId: voiceSpaceId,
          channelId: voiceChannelId,
        }),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        onClose();
      },
      onError: (err: Error) => setError(err.message),
    });

    const spaces = app.spaces.positioned;
    const selectedSpace =
      spaces.find((space) => space.id === voiceSpaceId) ??
      (voiceSpaceId ? app.spaces.get(voiceSpaceId) : undefined) ??
      null;
    const voiceChannels = selectedSpace
      ? selectedSpace.channels
          .filter((channel) => channel.isVoiceChannel)
          .sort(
            (first, second) => (first.position ?? 0) - (second.position ?? 0),
          )
      : [];

    return (
      <BottomSheet
        embedded
        open
        onClose={onClose}
        title={t("minecraftBridge.voiceModalTitle", { server: serverName })}
        elevation={app.settings?.preferEmbossed ? 4 : 2}
      >
        <Typography level="body-sm" textColor="muted">
          {t("minecraftBridge.voiceBindHint")}
        </Typography>

        {error && (
          <Typography color="danger" level="body-sm">
            {error}
          </Typography>
        )}

        {!binding && (
          <Box style={{ gap: 4 }}>
            <Typography level="body-xs" weight="bold">
              {t("minecraftBridge.voiceRoomName")}
            </Typography>
            <InputDefault
              fullWidth
              placeholder={DEFAULT_VOICE_ROOM}
              value={roomName}
              onChangeText={(value) => setRoomName(sanitizeServerId(value))}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Typography level="body-xs" textColor="muted">
              {t("minecraftBridge.voiceRoomNameHint")}
            </Typography>
          </Box>
        )}

        <Box style={{ gap: 6 }}>
          <Typography level="body-xs" weight="bold">
            {t("minecraftBridge.voiceSpace")}
          </Typography>
          {spaces.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.voiceNoSpaces")}
            </Typography>
          ) : (
            <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {spaces.map((space) => (
                <Button
                  key={space.id}
                  size="sm"
                  variant={voiceSpaceId === space.id ? "soft" : "plain"}
                  onPress={() => {
                    setVoiceSpaceId(space.id);
                    setVoiceChannelId("");
                  }}
                >
                  {space.name}
                </Button>
              ))}
            </Box>
          )}
        </Box>

        <Box style={{ gap: 6 }}>
          <Typography level="body-xs" weight="bold">
            {t("minecraftBridge.voiceChannel")}
          </Typography>
          {!voiceSpaceId ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.voicePickSpaceFirst")}
            </Typography>
          ) : voiceChannels.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("minecraftBridge.voiceNoChannels")}
            </Typography>
          ) : (
            <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {voiceChannels.map((channel) => (
                <Button
                  key={channel.id}
                  size="sm"
                  variant={voiceChannelId === channel.id ? "soft" : "plain"}
                  onPress={() => setVoiceChannelId(channel.id)}
                >
                  {channel.name ?? channel.id}
                </Button>
              ))}
            </Box>
          )}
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
              bindMutation.isPending || !voiceSpaceId || !voiceChannelId
            }
            onPress={() => bindMutation.mutate()}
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
