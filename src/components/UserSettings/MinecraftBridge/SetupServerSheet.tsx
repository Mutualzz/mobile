import { Button } from "@components/Button";
import { BottomSheet } from "@components/Keyboard";
import { useAppStore } from "@hooks/useStores";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCopyFeedback } from "./BridgeSettingsParts";

export const SetupServerSheet = observer(
  ({ bridgeId, onClose }: { bridgeId: string; onClose: () => void }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { copied, copyText } = useCopyFeedback<"command">();
    const [generatedCode, setGeneratedCode] = useState<string | null>(null);
    const [redeemCode, setRedeemCode] = useState("");
    const [pairedServerId, setPairedServerId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pairingsAtOpen] = useState(
      () => app.gateway.lastBridgePairing?.count ?? 0,
    );
    const pairing = app.gateway.lastBridgePairing;

    useEffect(() => {
      if (
        pairing &&
        pairing.bridgeId === bridgeId &&
        pairing.count > pairingsAtOpen
      )
        onClose();
    }, [pairing, bridgeId, pairingsAtOpen, onClose]);

    const generateCodeMutation = useMutation({
      mutationFn: async () => {
        const ack = await app.gateway.createBridgeSetupCode(bridgeId);
        if (!ack.ok) throw new Error(ack.message ?? "Something went wrong");
        return ack.code;
      },
      onSuccess: (code) => {
        setError(null);
        setGeneratedCode(code);
      },
      onError: (err: Error) => setError(err.message),
    });

    const redeemMutation = useMutation({
      mutationFn: async () => {
        const ack = await app.gateway.redeemBridgeSetupCode(
          bridgeId,
          redeemCode.trim(),
        );
        if (!ack.ok) throw new Error(ack.message ?? "Something went wrong");
        return ack.serverId;
      },
      onSuccess: (serverId) => {
        setError(null);
        setRedeemCode("");
        setPairedServerId(serverId);
      },
      onError: (err: Error) => setError(err.message),
    });

    return (
      <BottomSheet
        embedded
        open
        onClose={onClose}
        title={t("minecraftBridge.setupTitle")}
        elevation={app.settings?.preferEmbossed ? 4 : 2}
      >
        <Typography level="body-sm" textColor="muted">
          {t("minecraftBridge.setupHint")}
        </Typography>

        {error && (
          <Typography color="danger" level="body-sm">
            {error}
          </Typography>
        )}

        <Box style={{ gap: 8 }}>
          <Typography level="body-sm" weight="bold">
            {t("minecraftBridge.linkPathApp")}
          </Typography>
          {generatedCode ? (
            <Box style={{ gap: 8 }}>
              <Typography level="body-sm">
                {t("minecraftBridge.setupRunCommand")}
              </Typography>
              <Typography
                level="title-md"
                weight="bold"
                style={{ fontFamily: "monospace" }}
              >
                {t("minecraftBridge.setupCommand", { code: generatedCode })}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t("minecraftBridge.setupServerIdHint", {
                  code: generatedCode,
                })}
              </Typography>
              <Button
                size="sm"
                variant="soft"
                onPress={() =>
                  void copyText(`/mzsetup ${generatedCode}`, "command")
                }
              >
                {copied === "command"
                  ? t("minecraftBridge.copied")
                  : t("minecraftBridge.copyCommand")}
              </Button>
            </Box>
          ) : (
            <Button
              size="sm"
              disabled={generateCodeMutation.isPending}
              onPress={() => generateCodeMutation.mutate()}
            >
              {generateCodeMutation.isPending
                ? t("minecraftBridge.generating")
                : t("minecraftBridge.generateCode")}
            </Button>
          )}
        </Box>

        <Box style={{ gap: 8 }}>
          <Typography level="body-sm" weight="bold">
            {t("minecraftBridge.setupPathGame")}
          </Typography>
          <InputDefault
            fullWidth
            placeholder={t("minecraftBridge.redeemPlaceholder")}
            accessibilityLabel={t("minecraftBridge.setupCodeLabel")}
            value={redeemCode}
            onChangeText={(value) => setRedeemCode(value.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Button
            size="sm"
            disabled={redeemMutation.isPending || !redeemCode.trim()}
            onPress={() => redeemMutation.mutate()}
          >
            {redeemMutation.isPending
              ? t("minecraftBridge.setupRedeeming")
              : t("minecraftBridge.setupRedeem")}
          </Button>
          {pairedServerId && (
            <Typography level="body-sm" color="success">
              {t("minecraftBridge.setupRedeemed", {
                serverId: pairedServerId,
              })}
            </Typography>
          )}
        </Box>

        <Button variant="soft" color="neutral" onPress={onClose}>
          {tCommon("close")}
        </Button>
      </BottomSheet>
    );
  },
);
