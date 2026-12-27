import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { useChannelDeletePage } from "@components/Channel/ChannelDeletePage";
import { useChannelNotificationPage } from "@components/Channel/ChannelNotificationPage";
import { useChannelSettings } from "@components/ChannelSettings/ChannelSettingsPage";
import {
  ChannelFollowRow,
  ShowAllChannelsRows,
} from "@components/Channel/ChannelFollowRows";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSpaceInvitePage } from "@components/Space/SpaceInvitePage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { buildChannelUrl } from "@utils/appUrl";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import {
  BellIcon,
  CheckCircleIcon,
  GearIcon,
  LinkIcon,
  PaperPlaneTiltIcon,
  TrashIcon,
} from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function channelMenuAccess(space: Space, channel: Channel) {
  const me = space.members.me;
  const isCategory = channel.isCategory;
  const canInvite =
    !isCategory && (me?.hasPermission("CreateInvites", channel) ?? false);
  const canEdit =
    me?.hasAnyPermission(["ManageChannels", "ManageRoles"], channel) ?? false;
  const canDelete = me?.hasPermission("ManageChannels", channel) ?? false;
  return { isCategory, canInvite, canEdit, canDelete };
}

const ChannelActionsPage = observer(
  ({ space, channel }: { space: Space; channel: Channel }) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const page = useSheetPage();
    const openNotifications = useChannelNotificationPage();
    const openInvite = useSpaceInvitePage();
    const openSettings = useChannelSettings();
    const openDelete = useChannelDeletePage();
    const { isCategory, canInvite, canEdit, canDelete } = channelMenuAccess(
      space,
      channel,
    );
    const readState = isCategory ? null : app.readStates.get(channel.id);

    const markAsRead = () => {
      void readState?.ack();
      void page.close();
    };

    const copyLink = async () => {
      await Clipboard.setStringAsync(
        buildChannelUrl(space.id, channel.id),
      ).catch(() => undefined);
      void page.close();
    };

    return (
      <SheetPage>
        <SheetSections>
          {readState ? (
            <SheetSection>
              <SheetRow
                label={t("contextMenu.markAsRead")}
                icon={CheckCircleIcon}
                disabled={!readState.isUnread}
                onPress={markAsRead}
              />
              <SheetRow
                label={t("contextMenu.notificationSettings")}
                icon={BellIcon}
                caret
                onPress={() =>
                  openNotifications(
                    channel.id,
                    `#${markdownToPlainText(channel.name)}`,
                  )
                }
              />
            </SheetSection>
          ) : null}
          <SheetSection>
            <ChannelFollowRow space={space} channel={channel} />
            {isCategory ? <ShowAllChannelsRows space={space} /> : null}
          </SheetSection>
          {isCategory ? null : (
            <SheetSection>
              {canInvite ? (
                <SheetRow
                  label={t("contextMenu.inviteToChannel")}
                  icon={PaperPlaneTiltIcon}
                  onPress={() => openInvite(space, channel)}
                />
              ) : null}
              <SheetRow
                label={t("contextMenu.copyLink")}
                icon={LinkIcon}
                onPress={() => void copyLink()}
              />
            </SheetSection>
          )}
          {canEdit ? (
            <SheetSection>
              <SheetRow
                label={
                  isCategory
                    ? t("contextMenu.editCategory")
                    : t("contextMenu.editChannel")
                }
                icon={GearIcon}
                caret
                onPress={() => openSettings(channel)}
              />
            </SheetSection>
          ) : null}
          {canDelete ? (
            <SheetSection>
              <SheetRow
                label={
                  isCategory
                    ? t("contextMenu.deleteCategory")
                    : t("contextMenu.deleteChannel")
                }
                icon={TrashIcon}
                danger
                onPress={() => openDelete(channel)}
              />
            </SheetSection>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);

export function useChannelActions() {
  const { push } = useSheetPage();

  return useCallback(
    (space: Space, channel: Channel) =>
      push(<ChannelActionsPage space={space} channel={channel} />, {
        key: `channel-actions-${channel.id}`,
        header: "entity",
        entity: {
          avatar: <ChannelEntityIcon channel={channel} />,
          name: markdownToPlainText(channel.name),
          nameNode: (
            <ChannelName
              name={channel.name}
              spaceId={channel.spaceId}
              level="body-lg"
              textStyle={{ fontWeight: "700" }}
            />
          ),
          detail: channel.parent?.name ?? undefined,
          detailNode: channel.parent?.name ? (
            <ChannelName
              name={channel.parent.name}
              spaceId={channel.spaceId}
              level="body-xs"
              textColor="muted"
            />
          ) : undefined,
        },
      }),
    [push],
  );
}
