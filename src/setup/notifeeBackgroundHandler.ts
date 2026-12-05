import notifee, { EventType } from "@notifee/react-native";
import { sendAndroidNotificationReply } from "@utils/notificationReply";
import { DM_REPLY_ACTION_ID } from "@utils/pushNotificationCategories";
import { openNotificationDeepLink } from "@utils/pushNotificationNavigation";
import { sendBackgroundNotificationReply } from "@utils/pushNotifications";

notifee.onBackgroundEvent(async ({ type, detail }) => {
  const notification = detail.notification;
  const data = notification?.data;
  if (!notification || !data || typeof data !== "object") return;

  if (type === EventType.PRESS) {
    await openNotificationDeepLink(data);
    return;
  }

  if (
    type !== EventType.ACTION_PRESS ||
    detail.pressAction?.id !== DM_REPLY_ACTION_ID
  ) {
    return;
  }

  const content = detail.input?.trim();
  const channelId = data.channelId;

  if (!content || typeof channelId !== "string") return;

  await sendAndroidNotificationReply(notification, () =>
    sendBackgroundNotificationReply(channelId, content),
  );
});
