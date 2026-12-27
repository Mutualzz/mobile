import { useCategoryCreatePage } from "@components/Channel/CategoryCreatePage";
import { useChannelCreatePage } from "@components/Channel/ChannelCreatePage";
import { SheetPage } from "@components/Sheet/SheetPage";
import {
  SheetQuickActions,
  type SheetQuickAction,
} from "@components/Sheet/SheetQuickActions";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { ProfileLinkKindIcon } from "@components/Profile/widgets/blocks/ProfileLinkKindIcon";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { spaceLinkDisplays } from "@components/Space/spaceLinks";
import { useSpaceInvitePage } from "@components/Space/SpaceInvitePage";
import { useSpaceActionConfirm } from "@components/SpaceSettings/SpaceActionConfirmPage";
import { useReport } from "@hooks/useReport";
import { useSheetPage } from "@hooks/useSheet";
import { useSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import { openExternalLink } from "@utils/openExternalLink";
import type { Channel } from "@stores/objects/Channel";
import { Invite } from "@stores/objects/Invite";
import type { Space } from "@stores/objects/Space";
import { buildSpaceUrl } from "@utils/appUrl";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import {
  ArrowsDownUpIcon,
  BellIcon,
  CheckCircleIcon,
  ClipboardIcon,
  DoorOpenIcon,
  FlagIcon,
  GearSixIcon,
  HashIcon,
  LinkIcon,
  PaperPlaneTiltIcon,
  UserCircleIcon,
} from "phosphor-react-native";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSpaceNotificationSettingsPage } from "./SpaceNotificationSettingsPage";
import { ShowAllChannelsRows } from "@components/Channel/ChannelFollowRows";
import { useSpaceSettingsMenu } from "./SpaceSettingsMenuPage";
import { spaceChannelReorderHref } from "./SpaceSettingsNavContent";

const ENTITY_ICON_SIZE = 32;

interface SpaceActionsPageProps {
  space: Space;
  channel?: Channel | null;
  fromRail?: boolean;
}

const SpaceActionsPage = observer(
  ({ space, channel, fromRail = false }: SpaceActionsPageProps) => {
    const { t } = useTranslation("space");
    const { t: tChat } = useTranslation("chat");
    const app = useAppStore();
    const { theme } = useTheme();
    const page = useSheetPage();
    const { navigate } = useAppNavigation();
    const { open: openReport } = useReport();
    const openInvite = useSpaceInvitePage();
    const openNotifications = useSpaceNotificationSettingsPage();
    const openSettings = useSpaceSettingsMenu();
    const openCreateChannel = useChannelCreatePage();
    const openCreateCategory = useCategoryCreatePage();
    const confirmSpaceAction = useSpaceActionConfirm();
    const { me, canManage } = useSpaceSettingsAccess(space);
    const isOwner = space.ownerId === app.account?.id;
    const canManageChannels = me?.hasPermission("ManageChannels") ?? false;
    const canInvite = me?.hasPermission("CreateInvites") ?? false;
    const vanityCode = space.activeVanityCode;

    useEffect(() => {
      const activeChannel = app.channels.active;
      const listChannel =
        channel ??
        (activeChannel?.spaceId === space.id ? activeChannel : undefined) ??
        space.visibleChannels.find(
          (visibleChannel) => visibleChannel.type !== ChannelType.Category,
        );
      if (!listChannel) return;
      app.gateway.ensureMemberList(space.id, listChannel.id);
    }, [app, channel, space]);

    const linkDisplays = spaceLinkDisplays(space.visibleLinks);

    const openLink = async (url: string) => {
      await page.close();
      void openExternalLink(app, url);
    };

    const copyUrl = async (url: string) => {
      await Clipboard.setStringAsync(url).catch(() => undefined);
      app.toasts.success(t("invites.copiedToClipboard"));
      void page.close();
    };

    const openChannelReorder = async () => {
      await page.close();
      navigate(spaceChannelReorderHref(space.id));
    };

    const openSpaceProfile = async () => {
      await page.close();
      navigate({
        pathname: "/settings/profile-editor",
        params: { spaceId: space.id },
      });
    };

    const markAsRead = () => {
      void space.markAsRead();
      void page.close();
    };

    const quickActions: SheetQuickAction[] = [
      ...(canInvite
        ? [
            {
              key: "invite",
              label: t("sheet.quickActions.invite"),
              Icon: PaperPlaneTiltIcon,
              onPress: () => openInvite(space),
            },
          ]
        : []),
      {
        key: "notifications",
        label: t("sheet.quickActions.notifications"),
        Icon: BellIcon,
        onPress: () => openNotifications(space),
      },
      ...(canManage
        ? [
            {
              key: "settings",
              label: t("sheet.quickActions.settings"),
              Icon: GearSixIcon,
              onPress: () => openSettings(space),
            },
          ]
        : []),
    ];

    return (
      <SheetPage>
        <SheetSections>
          <SheetQuickActions actions={quickActions} />
          {fromRail ? (
            <SheetSection>
              <SheetRow
                label={tChat("contextMenu.markAsRead")}
                icon={CheckCircleIcon}
                disabled={!space.hasUnread()}
                onPress={markAsRead}
              />
            </SheetSection>
          ) : null}
          {me ? (
            <SheetSection>
              <ShowAllChannelsRows space={space} />
            </SheetSection>
          ) : null}
          {canManageChannels ? (
            <SheetSection>
              <SheetRow
                label={tChat("contextMenu.createChannel")}
                icon={HashIcon}
                onPress={() => openCreateChannel(space)}
              />
              <SheetRow
                label={tChat("contextMenu.createCategory")}
                icon={ClipboardIcon}
                onPress={() => openCreateCategory(space)}
              />
              <SheetRow
                label={tChat("contextMenu.reorderChannels")}
                icon={ArrowsDownUpIcon}
                onPress={() => void openChannelReorder()}
              />
            </SheetSection>
          ) : null}
          {me ? (
            <SheetSection>
              <SheetRow
                label={t("spaceProfile.menuEdit")}
                icon={UserCircleIcon}
                onPress={() => void openSpaceProfile()}
              />
            </SheetSection>
          ) : null}
          {linkDisplays.length > 0 ? (
            <SheetSection label={t("menu.links")}>
              {linkDisplays.map((display) => (
                <SheetRow
                  key={display.url}
                  label={display.label}
                  start={
                    <ProfileLinkKindIcon
                      kind={display.kind}
                      size={20}
                      color={theme.typography.colors.primary}
                    />
                  }
                  onPress={() => void openLink(display.url)}
                />
              ))}
            </SheetSection>
          ) : null}
          <SheetSection>
            <SheetRow
              label={tChat("contextMenu.copyLink")}
              icon={LinkIcon}
              onPress={() => void copyUrl(buildSpaceUrl(space.id))}
            />
            {vanityCode ? (
              <SheetRow
                label={t("vanity.copyLink")}
                icon={LinkIcon}
                onPress={() => void copyUrl(Invite.constructUrl(vanityCode))}
              />
            ) : null}
          </SheetSection>
          {!isOwner ? (
            <SheetSection>
              <SheetRow
                label={tChat("contextMenu.reportSpace")}
                icon={FlagIcon}
                danger
                onPress={() =>
                  openReport({
                    targetType: "space",
                    targetId: space.id,
                    contentLabel: tChat("contextMenu.reportSpaceLabel"),
                  })
                }
              />
              <SheetRow
                label={tChat("contextMenu.leaveSpace")}
                icon={DoorOpenIcon}
                danger
                onPress={() => confirmSpaceAction(space, "leave")}
              />
            </SheetSection>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);

export function useSpaceActions() {
  const { push } = useSheetPage();

  return useCallback(
    (
      space: Space,
      options?: { channel?: Channel | null; fromRail?: boolean },
    ) =>
      push(
        <SpaceActionsPage
          space={space}
          channel={options?.channel}
          fromRail={options?.fromRail}
        />,
        {
          key: `space-actions-${space.id}`,
          header: "entity",
          entity: {
            avatar: <SpaceIcon space={space} size={ENTITY_ICON_SIZE} />,
            name: space.name,
          },
        },
      ),
    [push],
  );
}
