import { useAppStore } from "@hooks/useStores";
import { resolveResumePath } from "@mutualzz/client";
import { peekPendingNavigation } from "@utils/pendingNavigation";
import { splashBackgroundForScheme } from "@utils/splash";
import { getPendingWidgetLink } from "@utils/widgetLink";
import { Redirect, useRouter, type Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useColorScheme, View } from "react-native";

const IndexRoute = () => {
  const app = useAppStore();
  const router = useRouter();
  const scheme = useColorScheme();

  useEffect(() => {
    if (!app.isReady || !app.settings || !app.token) return;
    if (peekPendingNavigation() || getPendingWidgetLink()) return;

    if (app.joiningInviteCode) {
      router.replace(`/invite/${app.joiningInviteCode}`);
      return;
    }

    if (app.isGatewayReady && app.needsOnboarding) {
      router.replace("/onboarding");
      return;
    }

    if (app.pendingBotInvite && !app.needsOnboarding) {
      router.replace({
        pathname: "/oauth2/authorize",
        params: { ...app.pendingBotInvite },
      } as Href);
      return;
    }

    router.replace(
      resolveResumePath(
        app as Parameters<typeof resolveResumePath>[0],
        app.navigation.lastRoute,
      ) as Href,
    );
  }, [
    app.isReady,
    app.settings,
    app.token,
    app.isGatewayReady,
    app.needsOnboarding,
    router,
  ]);

  if (app.token) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: splashBackgroundForScheme(scheme),
        }}
      />
    );
  }

  return <Redirect href="/login" />;
};

export default observer(IndexRoute);
