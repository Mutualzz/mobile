import { Button } from "@components/Button";
import { BottomSheet } from "@components/Keyboard";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const RemoveServerSheet = observer(
  ({
    bridgeId,
    serverId,
    serverName,
    ownToken,
    onClose,
  }: {
    bridgeId: string;
    serverId: string;
    serverName: string;
    ownToken: boolean;
    onClose: () => void;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const [error, setError] = useState<string | null>(null);

    const removeMutation = useMutation({
      mutationFn: async () => {
        const ack = await app.gateway.removeBridgeServer(bridgeId, serverId);
        if (!ack.ok) throw new Error(ack.message ?? "Something went wrong");
      },
      onSuccess: onClose,
      onError: (err: Error) => setError(err.message),
    });

    return (
      <BottomSheet
        embedded
        open
        onClose={onClose}
        title={t("minecraftBridge.removeServerTitle", { name: serverName })}
        elevation={app.settings?.preferEmbossed ? 4 : 2}
      >
        <Typography level="body-sm">
          {t("minecraftBridge.removeServerBody")}
        </Typography>
        {ownToken ? (
          <Typography level="body-sm" textColor="muted">
            {t("minecraftBridge.removeServerOwnToken")}
          </Typography>
        ) : (
          <Typography level="body-sm" color="warning">
            {t("minecraftBridge.removeServerSharedToken")}
          </Typography>
        )}
        {error && (
          <Typography level="body-sm" color="danger">
            {error}
          </Typography>
        )}
        <Box style={{ flexDirection: "row", gap: 8 }}>
          <Button
            variant="plain"
            disabled={removeMutation.isPending}
            onPress={onClose}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            color="danger"
            disabled={removeMutation.isPending}
            onPress={() => removeMutation.mutate()}
          >
            {removeMutation.isPending
              ? t("minecraftBridge.removingServer")
              : t("minecraftBridge.removeServerConfirm")}
          </Button>
        </Box>
      </BottomSheet>
    );
  },
);
