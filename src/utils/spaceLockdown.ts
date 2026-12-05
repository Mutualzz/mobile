import type { Space } from "@stores/objects/Space";
import type { ToastStore } from "@stores/Toast.store";
import { getSpaceLockdownMessage as getSpaceLockdownMessageBase } from "@mutualzz/client";
import i18n from "../i18n";

const LOCKDOWN_TOAST_COOLDOWN_MS = 4000;
const LOCKDOWN_ALLOWED_SHEET_KEYS = new Set([
  "space-join",
  "whats-new",
  "incoming-call",
]);
const LOCKDOWN_ALLOWED_SHEET_PREFIXES = ["space-leave-confirm-", "report-"];

let lastLockdownToastAt = 0;

export function getSpaceLockdownMessage(_space: Space, isOwner: boolean) {
  return getSpaceLockdownMessageBase(i18n.t.bind(i18n), isOwner);
}

export function notifySpaceLockdownBlocked(toasts: ToastStore, force = false) {
  const now = Date.now();
  if (!force && now - lastLockdownToastAt < LOCKDOWN_TOAST_COOLDOWN_MS) return;
  lastLockdownToastAt = now;
  toasts.info(i18n.t("lockdown.toast", { ns: "space" }));
}

export function isSheetAllowedDuringSpaceLockdown(key: string) {
  if (LOCKDOWN_ALLOWED_SHEET_KEYS.has(key)) return true;
  return LOCKDOWN_ALLOWED_SHEET_PREFIXES.some((prefix) =>
    key.startsWith(prefix),
  );
}
