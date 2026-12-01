import {
  type BridgeDetail,
  type PluginConfig,
  pluginConfigTemplateYaml,
  pluginConfigYaml,
} from "@app-types/bridge";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useOpenBottomSheet } from "@hooks/useOpenBottomSheet";
import { useAppStore } from "@hooks/useStores";
import { Box, Divider, Typography } from "@mutualzz/ui-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import {
  BridgeCard,
  BridgeSection,
  useCopyFeedback,
} from "./BridgeSettingsParts";
import { SetupServerSheet } from "./SetupServerSheet";

const SETUP_SHEET_ID = "bridge-setup-server";

export const FreshConfigCard = ({
  bridgeId,
  config,
}: {
  bridgeId: string;
  config: PluginConfig;
}) => {
  const { t } = useTranslation("settings");
  const { openBottomSheet, closeBottomSheet } = useOpenBottomSheet();
  const { copied, copyText } = useCopyFeedback<"config">();

  const openSetup = () =>
    openBottomSheet(
      SETUP_SHEET_ID,
      <SetupServerSheet
        bridgeId={bridgeId}
        onClose={() => closeBottomSheet(SETUP_SHEET_ID)}
      />,
    );

  return (
    <BridgeCard>
      <Typography level="title-md" weight="bold">
        {t("minecraftBridge.pluginStepsTitle")}
      </Typography>
      <Typography level="body-sm" textColor="muted">
        {t("minecraftBridge.setupHint")}
      </Typography>
      <Button onPress={openSetup}>{t("minecraftBridge.setupServer")}</Button>
      <Divider lineColor="muted" />
      <Typography level="body-sm" weight="bold">
        {t("minecraftBridge.setupByHand")}
      </Typography>
      <Typography level="body-sm" color="warning">
        {t("minecraftBridge.tokenOnce")}
      </Typography>
      <Typography level="body-sm" textColor="muted">
        {t("minecraftBridge.pluginStep1")}
      </Typography>
      <Typography level="body-sm" textColor="muted">
        {t("minecraftBridge.pluginStep2")}
      </Typography>
      <Paper variant="soft" style={{ padding: 10, borderRadius: 8 }}>
        <Typography level="body-xs" style={{ fontFamily: "monospace" }}>
          {pluginConfigYaml(config)}
        </Typography>
      </Paper>
      <Button
        variant="soft"
        onPress={() => void copyText(pluginConfigYaml(config), "config")}
      >
        {copied === "config"
          ? t("minecraftBridge.copied")
          : t("minecraftBridge.copyConfig")}
      </Button>
      <Typography level="body-sm" textColor="muted">
        {t("minecraftBridge.pluginStep3")}
      </Typography>
    </BridgeCard>
  );
};

export const PluginSetupSection = observer(
  ({
    spaceId,
    detail,
    onConfig,
    onError,
  }: {
    spaceId: string;
    detail: BridgeDetail;
    onConfig: (config: PluginConfig) => void;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { openBottomSheet, closeBottomSheet } = useOpenBottomSheet();
    const { copied, copyText } = useCopyFeedback<"template">();

    const openSetup = () =>
      openBottomSheet(
        SETUP_SHEET_ID,
        <SetupServerSheet
          bridgeId={detail.id}
          onClose={() => closeBottomSheet(SETUP_SHEET_ID)}
        />,
      );

    const rotateMutation = useMutation({
      mutationFn: () =>
        app.rest.post<{ token: string; pluginConfig: PluginConfig }>(
          `/spaces/${spaceId}/bridge/token`,
          { serverId: detail.servers[0]?.serverId },
        ),
      onSuccess: (result) => {
        onError(null);
        onConfig(result.pluginConfig);
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
      },
      onError: (err: Error) => onError(err.message),
    });

    return (
      <BridgeSection
        title={t("minecraftBridge.pluginSetup")}
        description={t("minecraftBridge.configTemplateHint")}
      >
        <Typography level="body-xs" textColor="muted">
          {t("minecraftBridge.rotateWarning")}
        </Typography>
        <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Button size="sm" onPress={openSetup}>
            {t("minecraftBridge.setupServer")}
          </Button>
          <Button
            size="sm"
            color="warning"
            disabled={rotateMutation.isPending}
            onPress={() => rotateMutation.mutate()}
          >
            {rotateMutation.isPending
              ? t("minecraftBridge.rotating")
              : t("minecraftBridge.rotateToken")}
          </Button>
          <Button
            size="sm"
            variant="soft"
            onPress={() =>
              void copyText(
                pluginConfigTemplateYaml(
                  detail.servers[0]?.serverId ?? "my-server",
                ),
                "template",
              )
            }
          >
            {copied === "template"
              ? t("minecraftBridge.copied")
              : t("minecraftBridge.copyConfigTemplate")}
          </Button>
        </Box>
      </BridgeSection>
    );
  },
);
