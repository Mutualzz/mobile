import { BottomSheet } from "@components/Keyboard";
import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  spaceId: string;
  bridgeId: string;
  bridgeName: string;
  onClose: () => void;
  onDeleted?: () => void;
}

export const DeleteBridgeSheet = observer(
  ({ spaceId, bridgeId, bridgeName, onClose, onDeleted }: Props) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const queryClient = useQueryClient();

    const { mutate, isPending } = useMutation({
      mutationFn: () => app.rest.delete(`/spaces/${spaceId}/bridge`),
      onSuccess: () => {
        app.bridgeChat.clear(bridgeId);
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        void queryClient.invalidateQueries({ queryKey: ["me", "bridges"] });
        onDeleted?.();
        onClose();
      },
    });

    return (
      <BottomSheet
        embedded
        open
        onClose={onClose}
        title={t("minecraftBridge.deleteTitle", { name: bridgeName })}
        elevation={app.settings?.preferEmbossed ? 4 : 2}
      >
        <Typography level="body-sm" textColor="muted">
          {t("minecraftBridge.deleteEverything")}
        </Typography>
        <Typography level="body-sm" textColor="muted">
          {t("minecraftBridge.deleteArchiveHint")}
        </Typography>
        <Box style={{ flexDirection: "row", gap: 8 }}>
          <Button variant="plain" onPress={onClose} disabled={isPending}>
            {tCommon("cancel")}
          </Button>
          <Button color="danger" disabled={isPending} onPress={() => mutate()}>
            {isPending
              ? t("minecraftBridge.deleting")
              : t("minecraftBridge.delete")}
          </Button>
        </Box>
      </BottomSheet>
    );
  },
);
