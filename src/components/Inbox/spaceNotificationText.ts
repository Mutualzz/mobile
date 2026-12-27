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
  if (notification.type === "space_discovery_approved")
    return t("notifications.spaceDiscoveryApproved", { ns: "common", space });
  if (notification.type === "space_discovery_rejected")
    return notification.data.reason
      ? t("notifications.spaceDiscoveryRejectedReason", {
          ns: "common",
          space,
          reason: notification.data.reason,
        })
      : t("notifications.spaceDiscoveryRejected", { ns: "common", space });
  if (notification.type === "space_discovery_delisted")
    return t("notifications.spaceDiscoveryDelisted", {
      ns: "common",
      space,
      reason: notification.data.reason ?? "",
    });
  if (notification.type === "space_discovery_application")
    return t("notifications.spaceDiscoveryApplication", {
      ns: "common",
      space,
    });

  return code
    ? t("notifications.spaceVanityChanged", { ns: "common", space, code })
    : t("notifications.spaceVanityRemoved", { ns: "common", space });
};

const childSafetyAlertKeys = {
  match: "notifications.childSafetyMatch",
  record_failed: "notifications.childSafetyRecordFailed",
  ncmec_failed: "notifications.childSafetyNcmecFailed",
  scanner_down: "notifications.childSafetyScannerDown",
  report: "notifications.childSafetyReport",
} as const;

export const childSafetyAlertText = (
  notification: APINotification,
  t: TFunction,
): string => {
  const kind = notification.data.kind as keyof typeof childSafetyAlertKeys;
  if (notification.data.kind === "link_signal")
    return t(
      notification.data.userId
        ? "notifications.childSafetyLinkSignalUser"
        : "notifications.childSafetyLinkSignalSpace",
      { ns: "common" },
    );
  if (kind === "match" && notification.data.spaceId)
    return t("notifications.childSafetyMatchSpace", { ns: "common" });
  return t(childSafetyAlertKeys[kind] ?? "notifications.childSafetyMatch", {
    ns: "common",
  });
};

const safetyStaffAlertKeys = {
  removed: "notifications.safetyStaffRemoved",
  failed: "notifications.safetyStaffFailed",
  scanner_down: "notifications.safetyStaffScannerDown",
} as const;

const attachmentTargets = new Set(["message_attachment", "post_attachment"]);

export const safetyNotificationText = (
  notification: APINotification,
  t: TFunction,
): string => {
  const { data } = notification;
  const name =
    data.filename || t("notifications.safetyUnnamedUpload", { ns: "common" });
  const afterReview = data.afterReview === "true";

  switch (notification.type) {
    case "safety_media_removed":
      return t(
        afterReview
          ? "notifications.safetyMediaRemovedReview"
          : "notifications.safetyMediaRemoved",
        { ns: "common", name },
      );
    case "safety_post_marked_nsfw":
      return t(
        afterReview
          ? "notifications.safetyPostMarkedNsfwReview"
          : "notifications.safetyPostMarkedNsfw",
        { ns: "common" },
      );
    case "safety_media_review":
      return t("notifications.safetyMediaReview", { ns: "common", name });
    case "safety_media_cleared":
      return attachmentTargets.has(data.targetType ?? "")
        ? t("notifications.safetyMediaClearedAttachment", {
            ns: "common",
            name,
          })
        : t("notifications.safetyMediaClearedUpload", { ns: "common" });
    case "safety_staff_alert": {
      const kind = data.kind as keyof typeof safetyStaffAlertKeys;
      return t(
        safetyStaffAlertKeys[kind] ?? "notifications.safetyStaffRemoved",
        {
          ns: "common",
        },
      );
    }
    default:
      return "";
  }
};

export const spaceEventStartedText = (
  notification: APINotification,
  t: TFunction,
): string =>
  t("notifications.spaceEventStarted", {
    ns: "common",
    event: notification.data.eventName ?? "",
    space: notification.data.spaceName ?? "",
  });
