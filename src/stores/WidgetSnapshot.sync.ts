import type { AppStore } from "@stores/App.store";
import {
  linkServerWidgets,
  reloadInboxWidget,
  reloadSpaceWidget,
} from "@utils/serverWidgets";
import { bindWidgetActionHandlers } from "@utils/widgetActions";
import {
  buildWidgetSnapshot,
  inboxWidgetKey,
  spaceWidgetKey,
  syncWidgetAvatars,
  writeWidgetSnapshot,
} from "@utils/widgetSnapshot";
import { reaction } from "mobx";
import { Platform } from "react-native";

export function startWidgetSnapshotSync(app: AppStore) {
  if (Platform.OS !== "ios") return;
  bindWidgetActionHandlers(app);

  reaction(
    () => !!app.token && app.isGatewayReady,
    (ready) => {
      if (ready) void linkServerWidgets(app);
    },
    { fireImmediately: true },
  );

  reaction(
    () => (app.token && app.isGatewayReady ? inboxWidgetKey(app) : null),
    (unreadKey) => {
      if (unreadKey !== null) reloadInboxWidget();
    },
    { delay: 250 },
  );

  reaction(
    () => (app.token && app.isGatewayReady ? spaceWidgetKey(app) : null),
    (spaceKey) => {
      if (spaceKey !== null) reloadSpaceWidget();
    },
    { delay: 250 },
  );

  return reaction(
    () =>
      app.token && app.isGatewayReady
        ? JSON.stringify(buildWidgetSnapshot(app))
        : null,
    (snapshotJson) => {
      if (!snapshotJson) return;
      writeWidgetSnapshot(snapshotJson);
      void syncWidgetAvatars(app);
    },
    { fireImmediately: true, delay: 250 },
  );
}
