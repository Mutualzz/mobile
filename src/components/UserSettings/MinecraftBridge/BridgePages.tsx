import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import {
  isDiscordSnowflake,
  sanitizeServerId,
  type BridgeDetail,
  type CreatedBridgeResult,
  type MinecraftLink,
} from "@app-types/bridge";
import { Button } from "@components/Button";
import { MinecraftAvatar } from "@components/Minecraft/MinecraftAvatar";
import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import {
  CopyIcon,
  DiscordLogoIcon,
  SpeakerHighIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Linking, StyleSheet, View } from "react-native";
import { useCopyFeedback } from "./BridgeSettingsParts";

export type DiscordBinding = BridgeDetail["discordBindings"][number];
export type VoiceBinding = BridgeDetail["voiceBindings"][number];

const DEFAULT_VOICE_ROOM = "default";
const SPACE_ICON_SIZE = 32;

interface DiscordStatus {
  botInviteUrl: string | null;
}

interface ServerTarget {
  spaceId: string;
  serverId: string;
  serverName: string;
}

function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Typography
      level="body-sm"
      color="danger"
      variant="plain"
      accessibilityLiveRegion="polite"
    >
      {message}
    </Typography>
  );
}

function Caption({ children }: { children: ReactNode }) {
  return (
    <Typography level="body-sm" textColor="muted">
      {children}
    </Typography>
  );
}

function CardBlock({ children }: { children: ReactNode }) {
  return <View style={styles.cardBlock}>{children}</View>;
}

const CreateBridgePage = observer(
  ({
    spaceId,
    onCreated,
  }: {
    spaceId: string;
    onCreated: (bridge: CreatedBridgeResult) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const queryClient = useQueryClient();
    const [name, setName] = useState("");
    const [serverId, setServerId] = useState("");
    const [error, setError] = useState<string | null>(null);

    const { mutate: create, isPending } = useMutation({
      mutationKey: ["create-bridge", spaceId],
      mutationFn: () =>
        app.rest.post<CreatedBridgeResult>(`/spaces/${spaceId}/bridge`, {
          name: name.trim() || t("minecraftBridge.namePlaceholder"),
          serverId: sanitizeServerId(serverId),
        }),
      onSuccess: async (created) => {
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        onCreated(created);
        await page.close();
      },
      onError: (exception: Error) => setError(exception.message),
    });

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={t("minecraftBridge.create")}
            pendingLabel={t("minecraftBridge.creating")}
            pending={isPending}
            disabled={serverId.trim().length === 0}
            onPress={() => create()}
          />
        }
      >
        <View style={styles.body}>
          <Caption>{t("minecraftBridge.getStartedHint")}</Caption>
          <SheetField
            label={t("minecraftBridge.name")}
            placeholder={t("minecraftBridge.namePlaceholder")}
            value={name}
            onChangeText={setName}
            autoCapitalize="sentences"
          />
          <SheetField
            label={t("minecraftBridge.serverId")}
            placeholder={t("minecraftBridge.serverIdPlaceholder")}
            caption={t("minecraftBridge.serverIdHint")}
            value={serverId}
            onChangeText={(value) => setServerId(sanitizeServerId(value))}
            autoCorrect={false}
          />
          <ErrorText message={error} />
        </View>
      </SheetPage>
    );
  },
);

const DeleteBridgePage = observer(
  ({
    spaceId,
    bridgeId,
    onDeleted,
  }: {
    spaceId: string;
    bridgeId: string;
    onDeleted?: () => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const queryClient = useQueryClient();

    const { mutate: deleteBridge, isPending } = useMutation({
      mutationKey: ["delete-bridge", spaceId],
      mutationFn: () => app.rest.delete(`/spaces/${spaceId}/bridge`),
      onSuccess: async () => {
        app.bridgeChat.clear(bridgeId);
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        void queryClient.invalidateQueries({ queryKey: ["me", "bridges"] });
        onDeleted?.();
        await page.close();
      },
    });

    return (
      <SheetConfirmPage
        description={t("minecraftBridge.deleteEverything")}
        confirmLabel={t("minecraftBridge.delete")}
        pendingLabel={t("minecraftBridge.deleting")}
        pending={isPending}
        onConfirm={() => deleteBridge()}
        onCancel={() => void page.close()}
      >
        <Caption>{t("minecraftBridge.deleteArchiveHint")}</Caption>
      </SheetConfirmPage>
    );
  },
);

export const LinkAccountPage = observer(
  ({ spaceId, bridgeId }: { spaceId: string; bridgeId: string }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const queryClient = useQueryClient();
    const { copied, copyText } = useCopyFeedback<"code">();
    const [generatedCode, setGeneratedCode] = useState<string | null>(null);
    const [redeemCode, setRedeemCode] = useState("");
    const [error, setError] = useState<string | null>(null);

    const { data: link } = useQuery({
      queryKey: ["me", "bridges", "link"],
      queryFn: () => app.rest.get<MinecraftLink | null>("/@me/bridges/link"),
    });

    useEffect(() => {
      if (link) void page.close();
    }, [link, page]);

    const generateCode = useMutation({
      mutationKey: ["bridge-link-code", bridgeId],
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
      onError: (exception: Error) => setError(exception.message),
    });

    const redeem = useMutation({
      mutationKey: ["bridge-link-redeem", bridgeId],
      mutationFn: () =>
        app.rest.post<{ ok: boolean; joinedCount?: number }>(
          "/@me/bridges/link/redeem",
          { code: redeemCode.trim() },
        ),
      onSuccess: (result) => {
        setError(null);
        setRedeemCode("");
        void queryClient.invalidateQueries({
          queryKey: ["me", "bridges", "link"],
        });
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        if ((result.joinedCount ?? 0) > 0) {
          app.toasts.success(
            t("minecraftBridge.joinedBridges", { count: result.joinedCount }),
          );
        }
      },
      onError: (exception: Error) => setError(exception.message),
    });

    return (
      <SheetPage>
        <View style={styles.body}>
          <Caption>{t("minecraftBridge.linkHint")}</Caption>
          <SheetSections>
            <SheetSection label={t("minecraftBridge.linkPathApp")}>
              {generatedCode ? (
                <CardBlock key="code">
                  <Typography level="body-sm">
                    {t("minecraftBridge.yourCode")}
                  </Typography>
                  <Typography
                    level="title-md"
                    weight="bold"
                    style={styles.command}
                  >
                    {t("minecraftBridge.codeCommand", { code: generatedCode })}
                  </Typography>
                </CardBlock>
              ) : null}
              {generatedCode ? (
                <SheetRow
                  key="copy"
                  label={
                    copied === "code"
                      ? t("minecraftBridge.copied")
                      : t("minecraftBridge.copyConfig")
                  }
                  icon={CopyIcon}
                  onPress={() =>
                    void copyText(`/mzlink ${generatedCode}`, "code")
                  }
                />
              ) : (
                <SheetRow
                  key="generate"
                  label={
                    generateCode.isPending
                      ? t("minecraftBridge.generating")
                      : t("minecraftBridge.generateCode")
                  }
                  disabled={generateCode.isPending}
                  onPress={() => generateCode.mutate()}
                />
              )}
            </SheetSection>
            <SheetSection label={t("minecraftBridge.linkPathGame")}>
              <CardBlock>
                <SheetField
                  label={t("minecraftBridge.redeemTitle")}
                  placeholder={t("minecraftBridge.redeemPlaceholder")}
                  value={redeemCode}
                  onChangeText={(value) => setRedeemCode(value.toUpperCase())}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
                <Button
                  size="sm"
                  disabled={redeem.isPending || !redeemCode.trim()}
                  onPress={() => redeem.mutate()}
                >
                  {redeem.isPending
                    ? t("minecraftBridge.redeeming")
                    : t("minecraftBridge.redeem")}
                </Button>
              </CardBlock>
            </SheetSection>
          </SheetSections>
          <ErrorText message={error} />
        </View>
      </SheetPage>
    );
  },
);

const UnlinkMinecraftPage = observer(
  ({ minecraftName }: { minecraftName: string }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const queryClient = useQueryClient();

    const { mutate: unlink, isPending } = useMutation({
      mutationKey: ["bridge-unlink"],
      mutationFn: () => app.rest.delete("/@me/bridges/link"),
      onSuccess: async () => {
        queryClient.setQueryData(["me", "bridges", "link"], null);
        await page.close();
      },
    });

    return (
      <SheetConfirmPage
        description={t("minecraftBridge.unlinkConfirm", {
          name: minecraftName,
        })}
        confirmLabel={t("minecraftBridge.unlink")}
        pendingLabel={t("minecraftBridge.unlinking")}
        pending={isPending}
        onConfirm={() => unlink()}
        onCancel={() => void page.close()}
      />
    );
  },
);

const SetupServerPage = observer(({ bridgeId }: { bridgeId: string }) => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const page = useSheetPage();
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
      void page.close();
  }, [pairing, bridgeId, pairingsAtOpen, page]);

  const generateCode = useMutation({
    mutationKey: ["bridge-setup-code", bridgeId],
    mutationFn: async () => {
      const ack = await app.gateway.createBridgeSetupCode(bridgeId);
      if (!ack.ok) throw new Error(ack.message ?? tCommon("errors.unknown"));
      return ack.code;
    },
    onSuccess: (code) => {
      setError(null);
      setGeneratedCode(code);
    },
    onError: (exception: Error) => setError(exception.message),
  });

  const redeem = useMutation({
    mutationKey: ["bridge-setup-redeem", bridgeId],
    mutationFn: async () => {
      const ack = await app.gateway.redeemBridgeSetupCode(
        bridgeId,
        redeemCode.trim(),
      );
      if (!ack.ok) throw new Error(ack.message ?? tCommon("errors.unknown"));
      return ack.serverId;
    },
    onSuccess: (serverId) => {
      setError(null);
      setRedeemCode("");
      setPairedServerId(serverId);
    },
    onError: (exception: Error) => setError(exception.message),
  });

  return (
    <SheetPage>
      <View style={styles.body}>
        <Caption>{t("minecraftBridge.setupHint")}</Caption>
        <SheetSections>
          <SheetSection label={t("minecraftBridge.linkPathApp")}>
            {generatedCode ? (
              <CardBlock key="command">
                <Typography level="body-sm">
                  {t("minecraftBridge.setupRunCommand")}
                </Typography>
                <Typography
                  level="title-md"
                  weight="bold"
                  style={styles.command}
                >
                  {t("minecraftBridge.setupCommand", { code: generatedCode })}
                </Typography>
                <Typography level="body-xs" textColor="muted">
                  {t("minecraftBridge.setupServerIdHint", {
                    code: generatedCode,
                  })}
                </Typography>
              </CardBlock>
            ) : null}
            {generatedCode ? (
              <SheetRow
                key="copy"
                label={
                  copied === "command"
                    ? t("minecraftBridge.copied")
                    : t("minecraftBridge.copyCommand")
                }
                icon={CopyIcon}
                onPress={() =>
                  void copyText(`/mzsetup ${generatedCode}`, "command")
                }
              />
            ) : (
              <SheetRow
                key="generate"
                label={
                  generateCode.isPending
                    ? t("minecraftBridge.generating")
                    : t("minecraftBridge.generateCode")
                }
                disabled={generateCode.isPending}
                onPress={() => generateCode.mutate()}
              />
            )}
          </SheetSection>
          <SheetSection label={t("minecraftBridge.setupPathGame")}>
            <CardBlock>
              <SheetField
                label={t("minecraftBridge.setupCodeLabel")}
                placeholder={t("minecraftBridge.redeemPlaceholder")}
                value={redeemCode}
                onChangeText={(value) => setRedeemCode(value.toUpperCase())}
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <Button
                size="sm"
                disabled={redeem.isPending || !redeemCode.trim()}
                onPress={() => redeem.mutate()}
              >
                {redeem.isPending
                  ? t("minecraftBridge.setupRedeeming")
                  : t("minecraftBridge.setupRedeem")}
              </Button>
              {pairedServerId ? (
                <Typography level="body-sm" color="success" variant="plain">
                  {t("minecraftBridge.setupRedeemed", {
                    serverId: pairedServerId,
                  })}
                </Typography>
              ) : null}
            </CardBlock>
          </SheetSection>
        </SheetSections>
        <ErrorText message={error} />
      </View>
    </SheetPage>
  );
});

const RemoveServerPage = observer(
  ({
    bridgeId,
    serverId,
    ownToken,
  }: {
    bridgeId: string;
    serverId: string;
    ownToken: boolean;
  }) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const page = useSheetPage();
    const [error, setError] = useState<string | null>(null);

    const { mutate: removeServer, isPending } = useMutation({
      mutationKey: ["bridge-remove-server", bridgeId, serverId],
      mutationFn: async () => {
        const ack = await app.gateway.removeBridgeServer(bridgeId, serverId);
        if (!ack.ok) throw new Error(ack.message ?? tCommon("errors.unknown"));
      },
      onSuccess: () => void page.close(),
      onError: (exception: Error) => setError(exception.message),
    });

    return (
      <SheetConfirmPage
        description={t("minecraftBridge.removeServerBody")}
        confirmLabel={t("minecraftBridge.removeServerConfirm")}
        pendingLabel={t("minecraftBridge.removingServer")}
        pending={isPending}
        error={error}
        onConfirm={() => removeServer()}
        onCancel={() => void page.close()}
      >
        {ownToken ? (
          <Typography level="body-xs" textColor="muted">
            {t("minecraftBridge.removeServerOwnToken")}
          </Typography>
        ) : (
          <Typography level="body-xs" color="warning" variant="plain">
            {t("minecraftBridge.removeServerSharedToken")}
          </Typography>
        )}
      </SheetConfirmPage>
    );
  },
);

const DiscordBindingPage = observer(
  ({
    spaceId,
    serverId,
    binding,
  }: ServerTarget & { binding?: DiscordBinding }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const queryClient = useQueryClient();
    const [guildId, setGuildId] = useState(binding?.guildId ?? "");
    const [channelId, setChannelId] = useState(binding?.channelId ?? "");
    const [error, setError] = useState<string | null>(null);

    const { data: discordStatus } = useQuery({
      queryKey: ["me", "bridges", "discord", "status"],
      queryFn: () => app.rest.get<DiscordStatus>("/@me/bridges/discord/status"),
    });
    const botInviteUrl = discordStatus?.botInviteUrl;

    const { mutate: bind, isPending } = useMutation({
      mutationKey: ["bridge-discord-bind", spaceId, serverId],
      mutationFn: () =>
        app.rest.put(`/spaces/${spaceId}/bridge/discord`, {
          serverId,
          guildId: guildId.trim(),
          channelId: channelId.trim(),
        }),
      onSuccess: async () => {
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        await page.close();
      },
      onError: (exception: Error) => setError(exception.message),
    });

    const save = () => {
      if (!isDiscordSnowflake(guildId) || !isDiscordSnowflake(channelId)) {
        setError(t("minecraftBridge.discordInvalidId"));
        return;
      }
      setError(null);
      bind();
    };

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={
              binding
                ? t("minecraftBridge.updateBinding")
                : t("minecraftBridge.saveBinding")
            }
            pendingLabel={t("minecraftBridge.saving")}
            pending={isPending}
            disabled={!guildId.trim() || !channelId.trim()}
            onPress={save}
          />
        }
      >
        <View style={styles.body}>
          <Caption>{t("minecraftBridge.discordBindHint")}</Caption>
          <View style={styles.steps}>
            {(
              [
                "discordHowToStep1",
                "discordHowToStep2",
                "discordHowToStep3",
                "discordHowToStep4",
              ] as const
            ).map((stepKey) => (
              <Typography key={stepKey} level="body-xs" textColor="muted">
                {t(`minecraftBridge.${stepKey}`)}
              </Typography>
            ))}
          </View>
          {botInviteUrl ? (
            <SheetSection>
              <SheetRow
                label={t("minecraftBridge.discordInviteBot")}
                icon={DiscordLogoIcon}
                onPress={() => void Linking.openURL(botInviteUrl)}
              />
            </SheetSection>
          ) : null}
          <SheetField
            label={t("minecraftBridge.guildId")}
            placeholder={t("minecraftBridge.guildIdPlaceholder")}
            value={guildId}
            onChangeText={(value) => setGuildId(value.replace(/\s/g, ""))}
            keyboardType="number-pad"
          />
          <SheetField
            label={t("minecraftBridge.channelId")}
            placeholder={t("minecraftBridge.channelIdPlaceholder")}
            caption={t("minecraftBridge.discordBotPermissions")}
            value={channelId}
            onChangeText={(value) => setChannelId(value.replace(/\s/g, ""))}
            keyboardType="number-pad"
          />
          <ErrorText message={error} />
        </View>
      </SheetPage>
    );
  },
);

const VoiceSpacePickerPage = observer(
  ({
    selectedId,
    onSelect,
  }: {
    selectedId: string;
    onSelect: (spaceId: string) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const spaces = app.spaces.positioned;

    return (
      <SheetPage>
        {spaces.length === 0 ? (
          <Caption>{t("minecraftBridge.voiceNoSpaces")}</Caption>
        ) : (
          <SheetSection>
            {spaces.map((space) => (
              <SheetRow
                key={space.id}
                label={space.name}
                start={<SpaceIcon space={space} size={SPACE_ICON_SIZE} />}
                selectionRole="radio"
                checked={space.id === selectedId}
                onPress={() => {
                  onSelect(space.id);
                  page.pop();
                }}
              />
            ))}
          </SheetSection>
        )}
      </SheetPage>
    );
  },
);

const VoiceChannelPickerPage = observer(
  ({
    voiceSpaceId,
    selectedId,
    onSelect,
  }: {
    voiceSpaceId: string;
    selectedId: string;
    onSelect: (channelId: string) => void;
  }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const voiceChannels =
      app.spaces
        .get(voiceSpaceId)
        ?.channels.filter((channel) => channel.isVoiceChannel)
        .sort(
          (first, second) => (first.position ?? 0) - (second.position ?? 0),
        ) ?? [];

    return (
      <SheetPage>
        {voiceChannels.length === 0 ? (
          <Caption>{t("minecraftBridge.voiceNoChannels")}</Caption>
        ) : (
          <SheetSection>
            {voiceChannels.map((channel) => (
              <SheetRow
                key={channel.id}
                label={markdownToPlainText(channel.name) || channel.id}
                labelNode={
                  channel.name ? (
                    <ChannelName
                      name={channel.name}
                      spaceId={channel.spaceId}
                      level="body-md"
                    />
                  ) : undefined
                }
                icon={SpeakerHighIcon}
                selectionRole="radio"
                checked={channel.id === selectedId}
                onPress={() => {
                  onSelect(channel.id);
                  page.pop();
                }}
              />
            ))}
          </SheetSection>
        )}
      </SheetPage>
    );
  },
);

const VoiceBindingPage = observer(
  ({
    spaceId,
    serverId,
    binding,
  }: ServerTarget & { binding?: VoiceBinding }) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const page = useSheetPage();
    const queryClient = useQueryClient();
    const [roomName, setRoomName] = useState(
      binding?.name ?? DEFAULT_VOICE_ROOM,
    );
    const [voiceSpaceId, setVoiceSpaceId] = useState(binding?.spaceId ?? "");
    const [voiceChannelId, setVoiceChannelId] = useState(
      binding?.channelId ?? "",
    );
    const [error, setError] = useState<string | null>(null);

    const { mutate: bind, isPending } = useMutation({
      mutationKey: ["bridge-voice-bind", spaceId, serverId],
      mutationFn: () =>
        app.rest.put(`/spaces/${spaceId}/bridge/voice`, {
          serverId,
          name: roomName.trim() || DEFAULT_VOICE_ROOM,
          spaceId: voiceSpaceId,
          channelId: voiceChannelId,
        }),
      onSuccess: async () => {
        void queryClient.invalidateQueries({
          queryKey: ["space", spaceId, "bridge"],
        });
        await page.close();
      },
      onError: (exception: Error) => setError(exception.message),
    });

    const selectedSpace = voiceSpaceId ? app.spaces.get(voiceSpaceId) : null;
    const selectedChannel = voiceChannelId
      ? selectedSpace?.channels.find((channel) => channel.id === voiceChannelId)
      : undefined;

    const openSpacePicker = () =>
      page.push(
        <VoiceSpacePickerPage
          selectedId={voiceSpaceId}
          onSelect={(nextSpaceId) => {
            if (nextSpaceId === voiceSpaceId) return;
            setVoiceSpaceId(nextSpaceId);
            setVoiceChannelId("");
          }}
        />,
        {
          key: "bridge-voice-space",
          title: t("minecraftBridge.voiceSpace"),
        },
      );

    const openChannelPicker = () =>
      page.push(
        <VoiceChannelPickerPage
          voiceSpaceId={voiceSpaceId}
          selectedId={voiceChannelId}
          onSelect={setVoiceChannelId}
        />,
        {
          key: "bridge-voice-channel",
          title: t("minecraftBridge.voiceChannel"),
        },
      );

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={
              binding
                ? t("minecraftBridge.updateBinding")
                : t("minecraftBridge.saveBinding")
            }
            pendingLabel={t("minecraftBridge.saving")}
            pending={isPending}
            disabled={!voiceSpaceId || !voiceChannelId}
            onPress={() => bind()}
          />
        }
      >
        <View style={styles.body}>
          <Caption>{t("minecraftBridge.voiceBindHint")}</Caption>
          {!binding ? (
            <SheetField
              label={t("minecraftBridge.voiceRoomName")}
              placeholder={DEFAULT_VOICE_ROOM}
              caption={t("minecraftBridge.voiceRoomNameHint")}
              value={roomName}
              onChangeText={(value) => setRoomName(sanitizeServerId(value))}
              autoCorrect={false}
            />
          ) : null}
          <SheetSection>
            <SheetRow
              label={t("minecraftBridge.voiceSpace")}
              description={selectedSpace?.name}
              start={
                selectedSpace ? (
                  <SpaceIcon space={selectedSpace} size={SPACE_ICON_SIZE} />
                ) : undefined
              }
              caret
              onPress={openSpacePicker}
            />
            <SheetRow
              label={t("minecraftBridge.voiceChannel")}
              description={
                selectedSpace
                  ? markdownToPlainText(selectedChannel?.name) || undefined
                  : t("minecraftBridge.voicePickSpaceFirst")
              }
              descriptionNode={
                selectedSpace && selectedChannel?.name ? (
                  <ChannelName
                    name={selectedChannel.name}
                    spaceId={selectedChannel.spaceId}
                    level="body-xs"
                    textColor="muted"
                  />
                ) : undefined
              }
              caret
              disabled={!selectedSpace}
              onPress={openChannelPicker}
            />
          </SheetSection>
          <ErrorText message={error} />
        </View>
      </SheetPage>
    );
  },
);

export function useBridgeSheets() {
  const { show } = useSheet();
  const { t } = useTranslation("settings");

  const openCreateBridge = useCallback(
    (spaceId: string, onCreated: (bridge: CreatedBridgeResult) => void) =>
      show(<CreateBridgePage spaceId={spaceId} onCreated={onCreated} />, {
        key: "bridge-create",
        title: t("minecraftBridge.createTitle"),
      }),
    [show, t],
  );

  const openDeleteBridge = useCallback(
    (
      spaceId: string,
      bridge: { id: string; name: string },
      onDeleted?: () => void,
    ) =>
      show(
        <DeleteBridgePage
          spaceId={spaceId}
          bridgeId={bridge.id}
          onDeleted={onDeleted}
        />,
        {
          key: `bridge-delete-${bridge.id}`,
          title: t("minecraftBridge.deleteTitle", { name: bridge.name }),
        },
      ),
    [show, t],
  );

  const openLinkAccount = useCallback(
    (spaceId: string, bridgeId: string) =>
      show(<LinkAccountPage spaceId={spaceId} bridgeId={bridgeId} />, {
        key: "bridge-link-account",
        title: t("minecraftBridge.linkTitle"),
      }),
    [show, t],
  );

  const openUnlinkMinecraft = useCallback(
    (link: MinecraftLink) =>
      show(<UnlinkMinecraftPage minecraftName={link.minecraftName} />, {
        key: "bridge-unlink",
        header: "entity",
        entity: {
          avatar: (
            <MinecraftAvatar
              uuid={link.minecraftUuid}
              name={link.minecraftName}
              size="md"
            />
          ),
          name: t("minecraftBridge.unlinkTitle", { name: link.minecraftName }),
        },
      }),
    [show, t],
  );

  const openSetupServer = useCallback(
    (bridgeId: string) =>
      show(<SetupServerPage bridgeId={bridgeId} />, {
        key: `bridge-setup-${bridgeId}`,
        title: t("minecraftBridge.setupTitle"),
      }),
    [show, t],
  );

  const openRemoveServer = useCallback(
    (bridgeId: string, server: ServerTarget & { ownToken: boolean }) =>
      show(
        <RemoveServerPage
          bridgeId={bridgeId}
          serverId={server.serverId}
          ownToken={server.ownToken}
        />,
        {
          key: `bridge-remove-${server.serverId}`,
          title: t("minecraftBridge.removeServerTitle", {
            name: server.serverName,
          }),
        },
      ),
    [show, t],
  );

  const openDiscordBinding = useCallback(
    (server: ServerTarget, binding?: DiscordBinding) =>
      show(<DiscordBindingPage {...server} binding={binding} />, {
        key: `bridge-discord-${server.serverId}`,
        title: t("minecraftBridge.discordModalTitle", {
          server: server.serverName,
        }),
      }),
    [show, t],
  );

  const openVoiceBinding = useCallback(
    (server: ServerTarget, binding?: VoiceBinding) =>
      show(<VoiceBindingPage {...server} binding={binding} />, {
        key: `bridge-voice-${server.serverId}`,
        title: t("minecraftBridge.voiceModalTitle", {
          server: server.serverName,
        }),
      }),
    [show, t],
  );

  return {
    openCreateBridge,
    openDeleteBridge,
    openLinkAccount,
    openUnlinkMinecraft,
    openSetupServer,
    openRemoveServer,
    openDiscordBinding,
    openVoiceBinding,
  };
}

const styles = StyleSheet.create({
  body: {
    gap: 16,
    paddingBottom: 8,
  },
  cardBlock: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  command: {
    fontFamily: "monospace",
  },
  steps: {
    gap: 4,
  },
});
