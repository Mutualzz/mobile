import notifee, { type Notification } from "@notifee/react-native";
import { ANDROID_MESSAGE_CHANNEL_ID } from "@utils/messageNotification.constants";
import i18n from "../i18n";

function getNotificationTag(notification: Notification) {
  const conversationId = notification.data?.conversationId;
  return (
    notification.android?.tag ??
    (typeof conversationId === "string" ? conversationId : undefined)
  );
}

async function showNotificationReplyFailed(notification: Notification) {
  await notifee.displayNotification({
    ...notification,
    subtitle: i18n.t("support.sendReplyFailed", { ns: "common" }),
    android: {
      pressAction: { id: "default" },
      ...notification.android,
      channelId: notification.android?.channelId ?? ANDROID_MESSAGE_CHANNEL_ID,
      tag: getNotificationTag(notification),
    },
  });
}

export async function sendAndroidNotificationReply(
  notification: Notification,
  sendReply: () => Promise<void>,
) {
  try {
    await sendReply();
  } catch (error) {
    console.warn("[push] notification reply failed", error);
    try {
      await showNotificationReplyFailed(notification);
    } catch (displayError) {
      console.warn("[push] failed to show reply error", displayError);
    }
  }
}
