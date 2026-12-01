import type { BridgeDetail, MinecraftLink } from "@app-types/bridge";
import { Button } from "@components/Button";
import { BottomSheet } from "@components/Keyboard";
import { MinecraftAvatar } from "@components/Minecraft/MinecraftAvatar";
import { UnlinkMinecraftSheet } from "@components/UserSettings/UnlinkMinecraftSheet";
import { useOpenBottomSheet } from "@hooks/useOpenBottomSheet";
import { useAppStore } from "@hooks/useStores";
import { Box, InputDefault, Typography } from "@mutualzz/ui-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { useCopyFeedback } from "./BridgeSettingsParts";

const LINK_SHEET_ID = "link-minecraft";
const UNLINK_SHEET_ID = "unlink-minecraft";

const LinkAccountSheet = observer(
  ({
    spaceId,
    bridgeId,
    onClose,
  }: {
    spaceId: string;
    bridgeId: string;
    onClose: () => void;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { copied, copyText } = useCopyFeedback<"code">();
    const [generatedCode, setGeneratedCode] = useState<string | null>(null);
    const [redeemCode, setRedeemCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    const linkQuery = useQuery({
      queryKey: ["me", "bridges", "link"],
      queryFn: () => app.rest.get<MinecraftLink | null>("/@me/bridges/link"),
    });

    useEffect(() => {
      if (linkQuery.data) onClose();
    }, [linkQuery.data, onClose]);

    const generateCodeMutation = useMutation({
      mutationFn: () =>
        app.rest.post<{ code?: string }>("/@me/bridges/link/code", {
          bridgeId,
        }),
      onSuccess: (result) => {
        setError(null);
        if (result.code) setGeneratedCode(result.code);
        void queryClient.invalidateQueries({
          queryKey: ["me", "bridges", "link"],
        });
      },
      onError: (err: Error) => setError(err.message),
    });

    const redeemMutation = useMutation({
      mutationFn: () =>
        app.rest.post<{ ok: boolean; joinedCount?: number }>(
          "/@me/bridges/link/redeem",
          { code: redeemCode.trim() },
        ),
      onSuccess: (data) => {
        setError(null);
        setRedeemCode("");
        void queryClient.invalidateQueries({
          queryKey: ["me", "bridges", "link"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        if ((data.joinedCount ?? 0) > 0) {
          Alert.alert(
            t("minecraftBridge.joinedBridges", { count: data.joinedCount }),
          );
        }
      },
      onError: (err: Error) => setError(err.message),
    });

    return (
      <BottomSheet
        embedded
        open
        onClose={onClose}
        title={t("minecraftBridge.linkTitle")}
        elevation={app.settings?.preferEmbossed ? 4 : 2}
      >
        <Typography level="body-sm" textColor="muted">
          {t("minecraftBridge.linkHint")}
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
                {t("minecraftBridge.yourCode")}
              </Typography>
              <Typography
                level="title-md"
                weight="bold"
                style={{ fontFamily: "monospace" }}
              >
                {t("minecraftBridge.codeCommand", { code: generatedCode })}
              </Typography>
              <Button
                size="sm"
                variant="soft"
                onPress={() =>
                  void copyText(`/mzlink ${generatedCode}`, "code")
                }
              >
                {copied === "code"
                  ? t("minecraftBridge.copied")
                  : t("minecraftBridge.copyConfig")}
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
            {t("minecraftBridge.linkPathGame")}
          </Typography>
          <InputDefault
            fullWidth
            placeholder={t("minecraftBridge.redeemPlaceholder")}
            accessibilityLabel={t("minecraftBridge.redeemTitle")}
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
              ? t("minecraftBridge.redeeming")
              : t("minecraftBridge.redeem")}
          </Button>
        </Box>

        <Button variant="soft" color="neutral" onPress={onClose}>
          {tCommon("close")}
        </Button>
      </BottomSheet>
    );
  },
);

export const AccountLinkRow = observer(
  ({
    spaceId,
    bridge,
    link,
  }: {
    spaceId: string;
    bridge: BridgeDetail;
    link?: MinecraftLink | null;
  }) => {
    const { t } = useTranslation("settings");
    const { openBottomSheet, closeBottomSheet } = useOpenBottomSheet();

    const openLink = () =>
      openBottomSheet(
        LINK_SHEET_ID,
        <LinkAccountSheet
          spaceId={spaceId}
          bridgeId={bridge.id}
          onClose={() => closeBottomSheet(LINK_SHEET_ID)}
        />,
      );

    const openUnlink = (current: MinecraftLink) =>
      openBottomSheet(
        UNLINK_SHEET_ID,
        <UnlinkMinecraftSheet
          minecraftName={current.minecraftName}
          minecraftUuid={current.minecraftUuid}
          onClose={() => closeBottomSheet(UNLINK_SHEET_ID)}
        />,
      );

    return (
      <Box style={{ gap: 6 }}>
        <Typography level="body-sm" weight="bold">
          {t("minecraftBridge.yourAccount")}
        </Typography>
        <Box style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Box
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              minWidth: 0,
            }}
          >
            {link ? (
              <>
                <MinecraftAvatar
                  uuid={link.minecraftUuid}
                  name={link.minecraftName}
                  size="sm"
                />
                <Typography level="body-sm" truncate="single">
                  {link.minecraftName}
                </Typography>
              </>
            ) : (
              <Typography level="body-sm" textColor="muted">
                {t("minecraftBridge.notLinked")}
                {!bridge.hubConnected &&
                  ` · ${t("minecraftBridge.hubDisconnected")}`}
              </Typography>
            )}
          </Box>
          {link ? (
            <Button
              size="sm"
              variant="soft"
              color="danger"
              onPress={() => openUnlink(link)}
            >
              {t("minecraftBridge.unlink")}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="soft"
              disabled={!bridge.hubConnected}
              onPress={openLink}
            >
              {t("minecraftBridge.linkAccount")}
            </Button>
          )}
        </Box>
      </Box>
    );
  },
);
