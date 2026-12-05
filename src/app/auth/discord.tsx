import { useAppStore } from "@hooks/useStores";
import type { DiscordOAuthExchangeResult } from "@mutualzz/client";
import type { APIPrivateUser } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import { setPendingDiscordImportGuild } from "@utils/discordImportReturn";
import { rememberOAuthVerifier, takeOAuthVerifier } from "@utils/oauthVerifier";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

const RESULT_ERROR_KEYS: Record<string, string> = {
  email_exists: "discordAuth.emailExists",
  import_no_guild: "discordAuth.importNoGuild",
};

const DiscordAuthCallback = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const router = useRouter();
  const { code, state } = useLocalSearchParams<{
    code?: string;
    state?: string;
  }>();
  const [message, setMessage] = useState(t("discordAuth.processing"));
  const handledState = useRef<string | null>(null);

  useEffect(() => {
    if (state && handledState.current === state) return;
    handledState.current = state ?? null;

    const verifier = state ? takeOAuthVerifier(state) : undefined;
    if (!code || !state || !verifier) {
      setMessage(t("discordAuth.invalidCallback"));
      return;
    }

    const finish = async () => {
      const result = await app.rest.post<DiscordOAuthExchangeResult>(
        "auth/discord/exchange",
        { code, state, verifier },
      );

      switch (result.result) {
        case "token":
          app.setToken(result.token);
          router.replace("/");
          return;
        case "pending":
          rememberOAuthVerifier(result.pendingId, verifier);
          router.replace(
            `/register/discord?pending=${encodeURIComponent(result.pendingId)}` as Href,
          );
          return;
        case "linked": {
          const user = await app.rest.get<APIPrivateUser>("/@me");
          app.setUser(user);
          void app.profiles.resolve(user.id, true);
          router.replace("/settings/connections");
          return;
        }
        case "import":
          if (app.needsOnboarding) {
            setPendingDiscordImportGuild(result.guildId);
            router.dismissTo("/onboarding");
            return;
          }
          router.replace(
            `/settings/connections?tab=discord-import&guild=${encodeURIComponent(result.guildId)}` as Href,
          );
          return;
        case "error":
          setMessage(t(RESULT_ERROR_KEYS[result.error] ?? "discordAuth.error"));
      }
    };

    finish().catch((error: unknown) => {
      const isAlreadyLinked =
        error instanceof Error && error.message.includes("already linked");
      setMessage(
        t(isAlreadyLinked ? "discordAuth.alreadyLinked" : "discordAuth.error"),
      );
    });
  }, [app, code, router, state, t]);

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <Typography>{message}</Typography>
    </View>
  );
};

export default observer(DiscordAuthCallback);
