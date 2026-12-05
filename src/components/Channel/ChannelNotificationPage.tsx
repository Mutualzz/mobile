import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { NotificationLevel, type Snowflake } from "@mutualzz/types";
import type { PatchChannelNotificationSettings } from "@mutualzz/validators";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

const NOTIFICATION_ROWS: {
  labelKey:
    | "contextMenu.useSpaceDefault"
    | "contextMenu.notificationAll"
    | "contextMenu.notificationMentions"
    | "contextMenu.notificationNothing"
    | "contextMenu.muteChannel"
    | "contextMenu.unmuteChannel";
  body: PatchChannelNotificationSettings;
}[] = [
  { labelKey: "contextMenu.useSpaceDefault", body: { useSpaceDefault: true } },
  {
    labelKey: "contextMenu.notificationAll",
    body: { notificationLevel: NotificationLevel.All, useSpaceDefault: false },
  },
  {
    labelKey: "contextMenu.notificationMentions",
    body: {
      notificationLevel: NotificationLevel.Mentions,
      useSpaceDefault: false,
    },
  },
  {
    labelKey: "contextMenu.notificationNothing",
    body: {
      notificationLevel: NotificationLevel.Nothing,
      useSpaceDefault: false,
    },
  },
  { labelKey: "contextMenu.muteChannel", body: { muteDuration: "forever" } },
  { labelKey: "contextMenu.unmuteChannel", body: { muteDuration: "off" } },
];

const ChannelNotificationPage = ({ channelId }: { channelId: Snowflake }) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {NOTIFICATION_ROWS.map((row) => (
            <SheetRow
              key={row.labelKey}
              label={t(row.labelKey)}
              onPress={() =>
                void app.readStates.patchNotificationSettings(
                  channelId,
                  row.body,
                )
              }
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

export function useChannelNotificationPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (channelId: Snowflake, subtitle: string) =>
      push(<ChannelNotificationPage channelId={channelId} />, {
        key: `channel-notifications-${channelId}`,
        title: t("contextMenu.notificationSettings"),
        subtitle,
      }),
    [push, t],
  );
}
