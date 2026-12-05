import { Button } from "@components/Button";
import {
  SettingsCard,
  SettingsScroll,
  SettingsToggleRow,
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import {
  CONNECTIONS_HEALTH_QUERY_KEY,
  connectionErrorMessage,
  FALLBACK_CONNECTION_PROVIDERS,
  USER_CONNECTIONS_QUERY_KEY,
  type ConnectionProvider,
  type ConnectionsHealthDto,
  type ProviderConnectionDto,
} from "@mutualzz/client";
import {
  ArrowSquareOutIcon,
  DiscordLogoIcon,
  GithubLogoIcon,
  SteamLogoIcon,
  TwitchLogoIcon,
} from "phosphor-react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Linking, StyleSheet } from "react-native";
import type { ReactNode } from "react";
import { type OAuthStart, rememberOAuthVerifier } from "@utils/oauthVerifier";

const ICON_SIZE = 28;

const PROVIDER_ICONS: Record<ConnectionProvider, ReactNode> = {
  github: <GithubLogoIcon size={ICON_SIZE} weight="fill" />,
  twitch: <TwitchLogoIcon size={ICON_SIZE} weight="fill" />,
  steam: <SteamLogoIcon size={ICON_SIZE} weight="fill" />,
};

function ConnectionHeader({
  icon,
  name,
  status,
  action,
}: {
  icon: ReactNode;
  name: string;
  status?: string;
  action?: ReactNode;
}) {
  return (
    <Box style={styles.headerRow}>
      <Box style={styles.headerIdentity}>
        {icon}
        <Box style={styles.headerText}>
          <Typography level="body-md" weight="bold">
            {name}
          </Typography>
          {status ? (
            <Typography level="body-sm" textColor="muted">
              {status}
            </Typography>
          ) : null}
        </Box>
      </Box>
      {action}
    </Box>
  );
}

export const AppConnectionsSettings = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const app = useAppStore();
  const queryClient = useQueryClient();

  const providersQuery = useQuery({
    queryKey: USER_CONNECTIONS_QUERY_KEY,
    queryFn: () =>
      app.rest.get<{ providers: ProviderConnectionDto[] }>("/@me/connections"),
    staleTime: 30_000,
  });

  const healthQuery = useQuery({
    queryKey: CONNECTIONS_HEALTH_QUERY_KEY,
    queryFn: () =>
      app.rest.get<ConnectionsHealthDto>("/@me/connections/health"),
    staleTime: 120_000,
  });

  const connectProviderMutation = useMutation({
    mutationFn: async (provider: ConnectionProvider) => {
      const returnTo = "mutualzz://connections/connected";
      const { url, state, verifier } = await app.rest.post<
        OAuthStart,
        { returnTo: string; verify: boolean }
      >(`/@me/connections/${provider}/oauth`, { returnTo, verify: true });
      rememberOAuthVerifier(state, verifier);
      await Linking.openURL(url);
    },
    onError: (error: { message?: string }) => {
      app.toasts.error(
        connectionErrorMessage(error, t("connections.connectError"), t),
      );
    },
  });

  const disconnectProviderMutation = useMutation({
    mutationFn: (provider: ConnectionProvider) =>
      app.rest.delete(`/@me/connections/${provider}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: USER_CONNECTIONS_QUERY_KEY,
      });
    },
  });

  const shareProviderMutation = useMutation({
    mutationFn: (options: {
      provider: ConnectionProvider;
      shareOnProfile: boolean;
    }) =>
      app.rest.patch<ProviderConnectionDto, { shareOnProfile: boolean }>(
        `/@me/connections/${options.provider}`,
        { shareOnProfile: options.shareOnProfile },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: USER_CONNECTIONS_QUERY_KEY,
      });
    },
  });

  const confirmDisconnect = async (name: string, onConfirm: () => void) => {
    const confirmed = await app.dialogs.confirm({
      title: t("connections.disconnectConfirm.title", { name }),
      description: t("connections.disconnectConfirm.body", { name }),
      confirmLabel: t("connections.disconnectConfirm.confirm"),
      cancelLabel: tCommon("cancel"),
      danger: true,
    });
    if (confirmed) onConfirm();
  };

  const isDiscordLinked = Boolean(app.account?.discordId);

  const linkDiscord = async () => {
    const { url, state, verifier } = await app.rest.get<OAuthStart>(
      "/@me/discord/link?client=mobile&verify=1",
    );
    rememberOAuthVerifier(state, verifier);
    await Linking.openURL(url);
  };

  const unlinkDiscord = async () => {
    await app.rest.delete("/@me/discord");
    if (app.account) app.account.discordId = null;
  };

  const providers =
    providersQuery.data?.providers ??
    FALLBACK_CONNECTION_PROVIDERS.map((provider) => ({
      provider,
      available: healthQuery.data?.[provider] ?? false,
      connected: false,
      displayName: null,
      externalUrl: null,
      shareOnProfile: true,
      expired: false,
    }));

  const showProvidersSkeleton =
    providersQuery.isPending && !providersQuery.data;

  const isConnecting = (provider: ConnectionProvider) =>
    connectProviderMutation.isPending &&
    connectProviderMutation.variables === provider;

  return (
    <SettingsScroll>
      <Box style={styles.cards}>
        <SettingsCard>
          <ConnectionHeader
            icon={<DiscordLogoIcon size={ICON_SIZE} weight="fill" />}
            name="Discord"
            status={
              isDiscordLinked
                ? t("connections.discord.linked")
                : t("connections.discord.unlinked")
            }
            action={
              isDiscordLinked ? (
                <Button
                  size="sm"
                  variant="outlined"
                  color="danger"
                  onPress={() =>
                    void confirmDisconnect(
                      "Discord",
                      () => void unlinkDiscord(),
                    )
                  }
                >
                  {t("discord.unlinkDiscord")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="solid"
                  onPress={() => void linkDiscord()}
                >
                  {t("discord.linkDiscord")}
                </Button>
              )
            }
          />
        </SettingsCard>

        {showProvidersSkeleton
          ? FALLBACK_CONNECTION_PROVIDERS.map((provider) => (
              <SettingsCard
                key={`skeleton-${provider}`}
                style={styles.skeletonCard}
              >
                <ConnectionHeader
                  icon={PROVIDER_ICONS[provider]}
                  name={t(`connections.${provider}.name`)}
                />
              </SettingsCard>
            ))
          : providers.map((provider) => {
              const name = t(`connections.${provider.provider}.name`);
              const status = provider.connected
                ? provider.displayName ||
                  t(`connections.${provider.provider}.connected`)
                : provider.available
                  ? t(`connections.${provider.provider}.disconnected`)
                  : t("connections.notConfigured");

              return (
                <SettingsCard key={provider.provider}>
                  <ConnectionHeader
                    icon={PROVIDER_ICONS[provider.provider]}
                    name={name}
                    status={status}
                    action={
                      provider.connected ? (
                        <Button
                          size="sm"
                          variant="outlined"
                          color="danger"
                          loading={
                            disconnectProviderMutation.isPending &&
                            disconnectProviderMutation.variables ===
                              provider.provider
                          }
                          onPress={() =>
                            void confirmDisconnect(name, () =>
                              disconnectProviderMutation.mutate(
                                provider.provider,
                              ),
                            )
                          }
                        >
                          {t(`connections.${provider.provider}.disconnect`)}
                        </Button>
                      ) : provider.available ? (
                        <Button
                          size="sm"
                          variant="solid"
                          loading={isConnecting(provider.provider)}
                          onPress={() =>
                            connectProviderMutation.mutate(provider.provider)
                          }
                        >
                          {t(`connections.${provider.provider}.connect`)}
                        </Button>
                      ) : (
                        <Typography level="body-sm" textColor="muted">
                          {t("connections.unavailable")}
                        </Typography>
                      )
                    }
                  />

                  {provider.connected && provider.externalUrl ? (
                    <Button
                      size="sm"
                      variant="plain"
                      startDecorator={<ArrowSquareOutIcon size={16} />}
                      style={styles.openProfile}
                      onPress={() =>
                        void Linking.openURL(provider.externalUrl ?? "")
                      }
                    >
                      {t("connections.openProfile")}
                    </Button>
                  ) : null}

                  {provider.connected && provider.expired ? (
                    <Box style={styles.expiredRow}>
                      <Typography
                        level="body-sm"
                        textColor={theme.colors.danger}
                        style={styles.expiredText}
                      >
                        {t("connections.expired")}
                      </Typography>
                      <Button
                        size="sm"
                        variant="solid"
                        loading={isConnecting(provider.provider)}
                        onPress={() =>
                          connectProviderMutation.mutate(provider.provider)
                        }
                      >
                        {t("connections.reconnect")}
                      </Button>
                    </Box>
                  ) : null}

                  {provider.connected ? (
                    <SettingsToggleRow
                      title={t("connections.showOnProfile")}
                      description={t("connections.showOnProfileDescription")}
                      checked={provider.shareOnProfile}
                      disabled={shareProviderMutation.isPending}
                      onChange={(checked) =>
                        shareProviderMutation.mutate({
                          provider: provider.provider,
                          shareOnProfile: checked,
                        })
                      }
                    />
                  ) : null}
                </SettingsCard>
              );
            })}
      </Box>
    </SettingsScroll>
  );
});

const styles = StyleSheet.create({
  cards: {
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerIdentity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  skeletonCard: {
    opacity: 0.45,
    minHeight: 72,
    justifyContent: "center",
  },
  openProfile: {
    alignSelf: "flex-start",
  },
  expiredRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  expiredText: {
    flex: 1,
    minWidth: 0,
  },
});
