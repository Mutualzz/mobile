import type { APINotification } from "@mutualzz/types";
import type { TFunction } from "i18next";

export const themeFontRemovedText = (
  notification: APINotification,
  t: TFunction,
): string =>
  t("notifications.themeFontRemoved", {
    ns: "common",
    font: notification.data.fontName ?? "",
    theme: notification.data.themeName ?? "",
  });

export const cosmeticRemovedText = (
  notification: APINotification,
  t: TFunction,
): string =>
  t("notifications.cosmeticRemoved", {
    ns: "common",
    name: notification.data.cosmeticName ?? "",
  });

export const spaceNotificationText = (
  notification: APINotification,
  t: TFunction,
): string => {
  const { spaceName: space = "", flag = "", code = "" } = notification.data;

  if (notification.type === "space_flag_granted")
    return t("notifications.spaceFlagGranted", { ns: "common", space, flag });
  if (notification.type === "space_flag_revoked")
    return t("notifications.spaceFlagRevoked", { ns: "common", space, flag });
  if (notification.type === "space_partner_rejected")
    return t("notifications.spacePartnerRejected", { ns: "common", space });

  return code
    ? t("notifications.spaceVanityChanged", { ns: "common", space, code })
    : t("notifications.spaceVanityRemoved", { ns: "common", space });
};
