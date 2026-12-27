import type { AppStore } from "@stores/App.store";
import { REST } from "@stores/REST.store";
import { Platform } from "react-native";
import {
  reloadNativeWidget,
  writeNativeWidgetCredentials,
} from "voice-live-activity";

const UP_NEXT_KIND = "MutualzzUpNext";
const INBOX_KIND = "MutualzzUnread";
const SPACE_KIND = "MutualzzPinnedSpace";
const RELOAD_DELAY_MS = 1500;

const reloadTimers = new Map<string, ReturnType<typeof setTimeout>>();
let linkedSessionToken: string | null = null;

function scheduleReload(kind: string) {
  if (Platform.OS !== "ios") return;
  clearTimeout(reloadTimers.get(kind));
  reloadTimers.set(
    kind,
    setTimeout(() => {
      reloadTimers.delete(kind);
      reloadNativeWidget(kind);
    }, RELOAD_DELAY_MS),
  );
}

export function reloadUpNextWidget() {
  scheduleReload(UP_NEXT_KIND);
}

export function reloadInboxWidget() {
  scheduleReload(INBOX_KIND);
}

export function reloadSpaceWidget() {
  scheduleReload(SPACE_KIND);
}

export async function linkServerWidgets(app: AppStore) {
  const sessionToken = app.token;
  if (Platform.OS !== "ios" || !sessionToken) return;

  if (linkedSessionToken !== sessionToken) {
    try {
      const { token } = await app.rest.post<{ token: string }>("widgets/token");
      if (app.token !== sessionToken) return;
      writeNativeWidgetCredentials(
        JSON.stringify({ token, widgetsUrl: REST.makeAPIUrl("widgets") }),
      );
      linkedSessionToken = sessionToken;
    } catch {
      return;
    }
  }
  reloadUpNextWidget();
  reloadInboxWidget();
  reloadSpaceWidget();
}

export function unlinkServerWidgets() {
  if (Platform.OS !== "ios") return;
  linkedSessionToken = null;
  writeNativeWidgetCredentials("");
  reloadNativeWidget(UP_NEXT_KIND);
  reloadNativeWidget(INBOX_KIND);
  reloadNativeWidget(SPACE_KIND);
}
