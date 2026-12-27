import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceBanner } from "@components/Space/SpaceBanner";
import { useChannelActions } from "@components/Channel/ChannelActionsPage";
import { useSpaceActions } from "@components/Space/sheet/SpaceActionsPage";
import { useChannelCreatePage } from "@components/Channel/ChannelCreatePage";
import { IconButton } from "@components/IconButton";
import { ChannelThreadRows } from "@components/Thread/ChannelThreadRows";
import { ChannelListItem } from "@components/Channel/ChannelListItem/ChannelListItem";
import { SidebarNavRow } from "@components/Channel/SidebarNavRow";
import { GuideGetStarted } from "@components/SpaceGuide/GuideGetStarted";
import { useActiveSpaceGuide } from "@components/SpaceGuide/useSpaceGuide";
import { SpaceBridgeRows } from "@components/Channel/SpaceBridgeRows";
import { SpaceEventsNavRow } from "@components/SpaceEvents/SpaceEventsNavRow";
import { Screen, ScreenHeader } from "@components/Screen/Screen";
import { useSpaceInvitePage } from "@components/Space/SpaceInvitePage";
import { useSpaceSettingsMenu } from "@components/Space/sheet/SpaceSettingsMenuPage";
import { useSpaceSettingsAccess } from "@hooks/useSpaceFromRoute";
import {
  CaretDownIcon,
  GearSixIcon,
  ListMagnifyingGlassIcon,
  SignpostIcon,
  UserPlusIcon,
} from "phosphor-react-native";
import { useChatPanelFocusTarget } from "@contexts/ChatPanels.context";
import { useKeyboardChromeInset } from "@hooks/useKeyboardChromeInset";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { type Channel } from "@stores/objects/Channel";
import { flattenChannels } from "@utils/channelReorder";
import { FlashList } from "@shopify/flash-list";
import { observer } from "mobx-react-lite";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import { useAppNavigation } from "@hooks/useAppNavigation";

const ESTIMATED_CHANNEL_ROW_HEIGHT = 40;
const ESTIMATED_CATEGORY_ROW_HEIGHT = 42;

export const ChannelList = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const tabBarInset = useKeyboardChromeInset();
  const panelFocusTarget = useChatPanelFocusTarget();

  const openSpaceActions = useSpaceActions();
  const openChannelCreate = useChannelCreatePage();
  const openChannelActions = useChannelActions();
  const openSpaceInvite = useSpaceInvitePage();
  const openSpaceSettings = useSpaceSettingsMenu();

  const space = app.spaces.active;
  const { onboarding, guide, loading: navLoading } = useActiveSpaceGuide(space);
  const customizable = !!onboarding?.enabled && onboarding.prompts.length > 0;
  const { me: spaceMe, canManage: canOpenSpaceSettings } =
    useSpaceSettingsAccess(space);
  const canInvite = spaceMe?.hasPermission("CreateInvites") ?? false;
  const spaceId = space?.id;
  const canManageChannels = !!spaceMe?.hasPermission("ManageChannels");
  const visibleChannels = space?.visibleChannels ?? [];
  const activeChannel = app.channels.active;
  const flatChannels = space ? flattenChannels(visibleChannels) : [];

  const toggleCategory = useCallback(
    (categoryId: string) => {
      if (!spaceId) return;
      app.channels.toggleCategoryCollapse(spaceId, categoryId);
    },
    [app.channels, spaceId],
  );

  const openCreateChannel = useCallback(
    (parent?: Channel) => {
      if (space) openChannelCreate(space, parent);
    },
    [openChannelCreate, space],
  );

  const renderChannel = useCallback(
    ({ item: channel }: { item: Channel }) => {
      if (!space) return null;
      const item = (
        <ChannelListItem
          channel={channel}
          isCategory={channel.type === ChannelType.Category}
          active={activeChannel?.id === channel.id}
          space={space}
          canManageChannels={canManageChannels}
          isCollapsed={app.channels.isCategoryCollapsed(space.id, channel.id)}
          onToggleCollapse={
            channel.type === ChannelType.Category
              ? () => toggleCategory(channel.id)
              : undefined
          }
          onCreateInCategory={
            channel.type === ChannelType.Category && canManageChannels
              ? () => openCreateChannel(channel)
              : undefined
          }
          onLongPress={() => openChannelActions(space, channel)}
        />
      );

      if (!channel.isTextChannel && !channel.isForum) return item;

      return (
        <>
          {item}
          <ChannelThreadRows parent={channel} />
        </>
      );
    },
    [
      activeChannel?.id,
      app.channels,
      canManageChannels,
      openChannelActions,
      openCreateChannel,
      space,
      toggleCategory,
    ],
  );

  if (!space) return null;

  const openGuide = () => navigate(`/spaces/guide/${space.id}`);
  const hasWallpaper = Boolean(theme.backgroundImageUrl);

  const listHeader = (
    <Box>
      <SpaceBanner key={space.id} space={space} />
      <Box mt={2} mb={2.5} gap={1.5}>
        {!navLoading && guide && (
          <>
            <GuideGetStarted space={space} guide={guide} onPress={openGuide} />
            <SidebarNavRow
              icon={SignpostIcon}
              iconWeight="bold"
              label={t("guide.title")}
              active={false}
              onPress={openGuide}
            />
          </>
        )}
        {!navLoading && <SpaceEventsNavRow space={space} />}
        <SidebarNavRow
          icon={ListMagnifyingGlassIcon}
          iconWeight="bold"
          label={
            customizable ? t("channelsRoles.title") : t("browseChannels.title")
          }
          active={false}
          onPress={() => navigate(`/spaces/browse/${space.id}`)}
        />
        <SpaceBridgeRows space={space} />
      </Box>
    </Box>
  );

  return (
    <Screen
      surfaceRole={hasWallpaper ? "chrome" : undefined}
      elevation={hasWallpaper ? 0 : undefined}
      style={{
        flexDirection: "column",
        width: "100%",
        borderTopLeftRadius: 8,
        borderBottomLeftRadius: 0,
        borderBottomWidth: 0,
        borderRightWidth: 0,
        flex: 1,
      }}
    >
      <ScreenHeader
        elevation={hasWallpaper ? 0 : undefined}
        style={{
          justifyContent: "space-between",
          borderLeftWidth: 0,
          borderRightWidth: 0,
          borderTopWidth: 0,
          ...(hasWallpaper ? { backgroundColor: "transparent" } : null),
        }}
      >
        <Pressable
          ref={panelFocusTarget}
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
          onPress={() => openSpaceActions(space, { channel: activeChannel })}
        >
          <SpaceBadge flags={space.flags.toBigInt()} size={14} />
          <Typography
            level="label-sm"
            weight="bold"
            truncate="single"
            style={{ flexShrink: 1 }}
          >
            {space.name}
          </Typography>
        </Pressable>
        <Box
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 2,
          }}
        >
          {canOpenSpaceSettings && (
            <IconButton
              accessibilityLabel={t("chrome.spaceSettings")}
              onPress={() => openSpaceSettings(space)}
              hitSlop={4}
              size={12}
              variant="plain"
            >
              <GearSixIcon weight="fill" />
            </IconButton>
          )}
          {canInvite && (
            <IconButton
              accessibilityLabel={t("chrome.createInviteA11y")}
              onPress={() => openSpaceInvite(space, activeChannel)}
              hitSlop={4}
              size={12}
              variant="plain"
            >
              <UserPlusIcon weight="fill" />
            </IconButton>
          )}
          <IconButton
            accessibilityLabel={t("chrome.spaceMenuA11y")}
            onPress={() => openSpaceActions(space, { channel: activeChannel })}
            hitSlop={4}
            size={12}
            variant="plain"
          >
            <CaretDownIcon weight="bold" />
          </IconButton>
        </Box>
      </ScreenHeader>
      <Box style={{ flex: 1 }}>
        <FlashList
          data={flatChannels}
          keyExtractor={(channel) => channel.id}
          renderItem={renderChannel}
          ListHeaderComponent={listHeader}
          drawDistance={250}
          overrideItemLayout={(
            layout: { span?: number; size?: number },
            item: Channel,
          ) => {
            layout.size =
              item.type === ChannelType.Category
                ? ESTIMATED_CATEGORY_ROW_HEIGHT
                : ESTIMATED_CHANNEL_ROW_HEIGHT;
          }}
          contentContainerStyle={{ paddingBottom: 12 + tabBarInset }}
        />
      </Box>
    </Screen>
  );
});
