import "react-native-get-random-values";
import "@setup/webrtc";
import "@setup/notifeeBackgroundHandler";
import "@setup/backgroundNotificationTask";
import "@setup/voiceForegroundService";
import "../i18n";

import { AppCrashFallback } from "@components/ErrorBoundary/AppCrashFallback";
import { BotModalPrompt } from "@components/MessageComponents/BotModalPrompt";
import { BootSplash } from "@components/BootSplash";
import { IncomingCallOverlay } from "@components/Call/IncomingCallOverlay";
import { ChangelogPrompt } from "@components/Changelog/ChangelogPrompt";
import { OnboardingGuard } from "@components/Onboarding/OnboardingGuard";
import { ProfileNudgePrompt } from "@components/Onboarding/ProfileNudgePrompt";
import { StreamViewerHost } from "@components/Voice/StreamViewerHost";
import { WidgetLinkHost } from "@components/Navigation/WidgetLinkHost";
import { NativeBaseline } from "@components/NativeBaseline/NativeBaseline";
import { NavigationWithTheme } from "@components/NavigationWithTheme";
import { UpdateRequiredScreen } from "@components/UpdateRequired/UpdateRequiredScreen";
import { AppTheme } from "@contexts/AppTheme.context";
import { SheetProvider } from "@contexts/Sheet.context";
import { usePushNotifications } from "@hooks/usePushNotifications";
import { useAppStore } from "@hooks/useStores";
import { Logger } from "@mutualzz/logger";
import { GatewayCloseCodes } from "@mutualzz/types";
import { GatewayStatus } from "@stores/Gateway.store";
import { QueryClientProvider } from "@tanstack/react-query";
import { calendarStrings } from "@mutualzz/client";
import { SheetOverlayContext, SkeletonProvider } from "@mutualzz/ui-native";
import { DialogHost } from "@components/Overlay/DialogHost";
import { ToastViewport } from "@components/Overlay/ToastViewport";
import { BottomSheetModalProvider } from "@expo/ui/community/bottom-sheet";
import dayjs from "dayjs";
import calendar from "dayjs/plugin/calendar";
import duration from "dayjs/plugin/duration";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  Stack,
  useNavigationContainerRef,
  type ErrorBoundaryProps,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { reaction } from "mobx";
import { observer } from "mobx-react-lite";
import { useEffect, useState, Fragment } from "react";
import { Platform, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { PortalHost } from "@rn-primitives/portal";
import { SheetCoverHost } from "@components/SheetHost/SheetCoverHost";
import { FullWindowOverlay } from "react-native-screens";

dayjs.extend(relativeTime);
dayjs.extend(calendar, calendarStrings);
dayjs.extend(duration);

SplashScreen.preventAutoHideAsync().catch(() => {
  return;
});

const WindowOverlay = Platform.OS === "ios" ? FullWindowOverlay : Fragment;

const sheetToastOverlay =
  Platform.OS === "android" ? <ToastViewport placement="sheet" /> : null;

const errorLogger = new Logger({ tag: "ErrorBoundary" });

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    errorLogger.error("Uncaught render error", error);
  }, [error]);

  return <AppCrashFallback onReload={retry} />;
}

const Root = () => {
  const app = useAppStore();
  const logger = new Logger({
    tag: "App",
  });
  const navigationRef = useNavigationContainerRef();
  const [showBootSplash, setShowBootSplash] = useState(true);
  const reducedMotion = app.settings?.reducedMotion ?? false;
  const modalAnimation = reducedMotion ? "none" : "slide_from_bottom";

  usePushNotifications(!!app.token);

  useEffect(() => {
    const onUnauthorized = () => {
      if (!app.token) return;
      void app.logout();
    };
    app.rest.on("unauthorized", onUnauthorized);
    return () => {
      app.rest.off("unauthorized", onUnauthorized);
    };
  }, [app]);

  useEffect(() => {
    (async () => {
      try {
        await app.loadSettings();
      } finally {
        app.setAppLoading(false);
      }
    })();

    const resetToLogin = () => {
      if (!navigationRef.isReady()) return;
      const rootState = navigationRef.getRootState();
      const rootStack = rootState?.routes[rootState.index]?.state;
      if (!rootStack?.key) return;
      navigationRef.dispatch({
        type: "RESET",
        target: rootStack.key,
        payload: { index: 0, routes: [{ name: "login" }] },
      });
    };

    const dispose = reaction(
      () => app.token,
      (value, previousValue) => {
        if (value) {
          app.rest.setToken(value);
          if (app.gateway.readyState === GatewayStatus.CLOSED) {
            app.setGatewayReady(false);
            if (app.gateway.shouldWaitForForeground()) return;
            void app.gateway.connect().catch((error) => {
              logger.error("Gateway connect failed", error);
              app.gateway.startReconnect();
            });
          } else {
            logger.debug("Gateway connect called but socket is not closed");
          }
        } else {
          logger.debug("user no longer authenticated");
          if (app.gateway.readyState === WebSocket.OPEN) {
            app.gateway.disconnect(
              GatewayCloseCodes.NotAuthenticated,
              "user is no longer authenticated",
            );
          }
          if (previousValue) resetToLogin();
        }
      },
      { fireImmediately: true },
    );

    return dispose;
  }, []);

  useEffect(() => {
    if (!app.isReady) return;

    const timer = setTimeout(() => {
      setShowBootSplash(false);
    }, 450);

    return () => clearTimeout(timer);
  }, [app.isReady]);

  return (
    <AppTheme>
      <SkeletonProvider animation={reducedMotion ? "none" : "shimmer"}>
        <View style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            {app.isReady ? (
              <QueryClientProvider client={app.queryClient}>
                <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
                  <NavigationWithTheme>
                    <NativeBaseline>
                      <SheetOverlayContext.Provider value={sheetToastOverlay}>
                        <SheetProvider>
                          <BottomSheetModalProvider>
                            {!app.updateRequired && (
                              <>
                                <ChangelogPrompt />
                                <ProfileNudgePrompt />
                                <OnboardingGuard />
                                <IncomingCallOverlay />
                                <WidgetLinkHost />
                                <BotModalPrompt />
                              </>
                            )}
                            <Stack screenOptions={{ headerShown: false }}>
                              <Stack.Screen name="(tabs)" />
                              <Stack.Screen name="onboarding" />
                              <Stack.Screen name="auth/discord" />
                              <Stack.Screen name="connections/callback" />
                              <Stack.Screen name="register/discord" />
                              <Stack.Screen
                                name="settings"
                                options={{
                                  presentation: "modal",
                                  animation: modalAnimation,
                                }}
                              />
                              <Stack.Screen
                                name="quick-switcher"
                                options={{
                                  presentation: "transparentModal",
                                  animation: "none",
                                }}
                              />
                              <Stack.Screen
                                name="staff"
                                options={{
                                  presentation: "modal",
                                  animation: modalAnimation,
                                }}
                              />
                            </Stack>
                            <SheetCoverHost />
                            <WindowOverlay>
                              <PortalHost />
                              <StreamViewerHost />
                              <ToastViewport placement="window" />
                              <DialogHost />
                            </WindowOverlay>
                          </BottomSheetModalProvider>
                        </SheetProvider>
                      </SheetOverlayContext.Provider>
                    </NativeBaseline>
                  </NavigationWithTheme>
                </KeyboardProvider>
              </QueryClientProvider>
            ) : null}
          </View>
          {app.isReady && app.updateRequired ? <UpdateRequiredScreen /> : null}
          {showBootSplash ? <BootSplash key="boot-splash" /> : null}
        </View>
      </SkeletonProvider>
    </AppTheme>
  );
};

export default observer(Root);
