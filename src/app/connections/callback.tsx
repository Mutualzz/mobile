import { useAppStore } from "@hooks/useStores";
import { USER_CONNECTIONS_QUERY_KEY } from "@mutualzz/client";
import { Typography } from "@mutualzz/ui-native";
import { takeOAuthVerifier } from "@utils/oauthVerifier";
import { useLocalSearchParams, useRouter } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";

const ConnectionsCallback = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const router = useRouter();
  const params = useLocalSearchParams<Record<string, string>>();
  const handledState = useRef<string | null>(null);

  useEffect(() => {
    const { state, code, iss } = params;
    if (state && handledState.current === state) return;
    handledState.current = state ?? null;

    const verifier = state ? takeOAuthVerifier(state) : undefined;
    if (!verifier) {
      router.replace(app.token ? "/settings/connections" : "/login");
      return;
    }

    const openid = Object.fromEntries(
      Object.entries(params).filter(([key]) => key.startsWith("openid.")),
    );

    app.rest
      .post("oauth/connections/complete", {
        state,
        code,
        iss,
        openid,
        verifier,
      })
      .then(() =>
        app.queryClient.invalidateQueries({
          queryKey: USER_CONNECTIONS_QUERY_KEY,
        }),
      )
      .catch(() => {
        Alert.alert(
          t("connections.connectFailed"),
          t("connections.connectError"),
        );
      })
      .finally(() => router.replace("/settings/connections"));
  }, [app, params, router, t]);

  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <Typography>{t("connections.connecting")}</Typography>
    </View>
  );
};

export default observer(ConnectionsCallback);
