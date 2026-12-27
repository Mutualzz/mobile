import { useLatestRef } from "@hooks/useLatestRef";
import { RoleName } from "@components/Role/RoleName";
import { ChannelName } from "@components/Channel/ChannelName";
import { MemberListItem } from "@components/MemberList/MemberListItem";
import { MembersPanelBackButton } from "@components/Navigation/MembersPanelBackButton";
import { Screen, ScreenHeader } from "@components/Screen/Screen";
import { SheetPage } from "@components/Sheet/SheetPage";
import { MemberRowSkeleton, SkeletonGroup } from "@components/Skeletons";
import { useChatMembersFocusTarget } from "@contexts/ChatPanels.context";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useSheet } from "@hooks/useSheet";
import { useUserActions } from "@hooks/useUserActions";
import { useAppStore } from "@hooks/useStores";
import {
  Box,
  Skeleton,
  Typography,
  useFontScale,
  scaledLayoutSize,
  useTheme,
} from "@mutualzz/ui-native";
import {
  MAX_MEMBER_LIST_WINDOW_CHUNKS,
  MEMBER_LIST_CHUNK_SIZE,
} from "@mutualzz/validators";
import { FlashList, type ViewToken } from "@shopify/flash-list";
import type { Channel } from "@stores/objects/Channel";
import type {
  MemberListGroupSummary,
  MemberListWindowRow,
} from "@stores/SpaceMemberWindow.store";
import { observer } from "mobx-react-lite";
import {
  CaretDownIcon,
  CaretRightIcon,
  UsersIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const WINDOW_DEBOUNCE_MS = 100;
const PLACEHOLDER_ROWS = 12;
const HEADER_ICON_SIZE = 20;
const SECTION_CARET_SIZE = 12;
const ROW_GAP = 4;

type VisibleRow =
  | { kind: "header"; group: MemberListGroupSummary; open: boolean }
  | { kind: "member"; absoluteIndex: number };

interface CollapsedGroups {
  channelId: string;
  groupIds: Set<string>;
}

interface Props {
  channel: Channel;
  inSheet?: boolean;
}

const EMPTY_GROUP_IDS = new Set<string>();

function buildVisibleRows(
  groups: MemberListGroupSummary[],
  collapsedGroupIds: Set<string>,
) {
  const visibleRows: VisibleRow[] = [];
  let absoluteStart = 0;

  for (const group of groups) {
    const open = !collapsedGroupIds.has(group.id);
    visibleRows.push({ kind: "header", group, open });
    if (open)
      for (let offset = 1; offset <= group.count; offset++)
        visibleRows.push({
          kind: "member",
          absoluteIndex: absoluteStart + offset,
        });
    absoluteStart += 1 + group.count;
  }

  return { visibleRows, absoluteTotal: absoluteStart };
}

function chunksForViewable(
  viewableItems: ViewToken<VisibleRow>[],
  absoluteTotal: number,
) {
  const visibleChunks = new Set<number>();
  for (const viewable of viewableItems)
    if (viewable.item.kind === "member")
      visibleChunks.add(
        Math.floor(viewable.item.absoluteIndex / MEMBER_LIST_CHUNK_SIZE),
      );

  if (!visibleChunks.size) return [0];

  const sortedChunks = [...visibleChunks].sort((left, right) => left - right);
  const chunks = new Set(sortedChunks);
  const firstChunk = sortedChunks[0];
  const lastChunk = sortedChunks[sortedChunks.length - 1];
  const lastAvailableChunk = Math.max(
    0,
    Math.ceil(absoluteTotal / MEMBER_LIST_CHUNK_SIZE) - 1,
  );

  if (chunks.size < MAX_MEMBER_LIST_WINDOW_CHUNKS && firstChunk > 0)
    chunks.add(firstChunk - 1);
  if (
    chunks.size < MAX_MEMBER_LIST_WINDOW_CHUNKS &&
    lastChunk < lastAvailableChunk
  )
    chunks.add(lastChunk + 1);

  return [...chunks]
    .sort((left, right) => left - right)
    .slice(0, MAX_MEMBER_LIST_WINDOW_CHUNKS);
}

interface ListSectionHeaderProps {
  name: string;
  roleName?: string | null;
  spaceId?: string | null;
  count: number;
  open: boolean;
  onToggle: () => void;
}

const ListSectionHeader = ({
  name,
  roleName,
  spaceId,
  count,
  open,
  onToggle,
}: ListSectionHeaderProps) => {
  const { theme } = useTheme();
  const iconColor = theme.typography.colors.primary;

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      aria-expanded={open}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: 24,
        paddingHorizontal: 8,
        paddingBottom: ROW_GAP,
      }}
    >
      <Box
        style={{ flexDirection: "row", alignItems: "center", flexShrink: 1 }}
      >
        {roleName ? (
          <RoleName name={roleName} spaceId={spaceId} level="label-xs" />
        ) : (
          <Typography level="label-xs">{name}</Typography>
        )}
        <Typography level="label-xs">{` - ${count}`}</Typography>
      </Box>
      {open ? (
        <CaretDownIcon
          weight="bold"
          size={SECTION_CARET_SIZE}
          color={iconColor}
        />
      ) : (
        <CaretRightIcon
          weight="bold"
          size={SECTION_CARET_SIZE}
          color={iconColor}
        />
      )}
    </Pressable>
  );
};

const MemberListPlaceholder = () => {
  const { t } = useTranslation("chat");

  return (
    <View style={{ flex: 1, paddingTop: 24, paddingHorizontal: 8 }}>
      <Skeleton
        width={120}
        fontSize={12}
        style={{ marginLeft: 8, marginBottom: 8 }}
      />
      <SkeletonGroup
        label={t("loadingMembersEllipsis")}
        count={PLACEHOLDER_ROWS}
        gap={ROW_GAP}
        render={(index) => <MemberRowSkeleton index={index} />}
      />
    </View>
  );
};

export const MemberListPanel = observer(({ channel, inSheet }: Props) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const fontScale = useFontScale();
  const insets = useSafeAreaInsets();
  const membersFocusTarget = useChatMembersFocusTarget();
  const openUserProfile = useOpenUserProfile();
  const { open: openUserActions } = useUserActions();
  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const channelId = channel.id;
  const spaceId = channel.spaceId ?? null;
  const space = spaceId ? app.spaces.get(spaceId) : null;
  const store = space?.memberListWindow ?? null;
  const storeMatchesChannel =
    Boolean(store?.received) && store?.channelId === channelId;
  const groups = storeMatchesChannel ? store?.groups : undefined;
  const rows = storeMatchesChannel ? store?.rows : undefined;
  const headerIconSize = scaledLayoutSize(HEADER_ICON_SIZE, fontScale, 1.35);

  const [collapsedGroups, setCollapsedGroups] = useState<CollapsedGroups>(
    () => ({ channelId, groupIds: new Set() }),
  );
  if (collapsedGroups.channelId !== channelId) {
    setCollapsedGroups({ channelId, groupIds: new Set() });
  }
  const collapsedGroupIds =
    collapsedGroups.channelId === channelId
      ? collapsedGroups.groupIds
      : EMPTY_GROUP_IDS;
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { visibleRows, absoluteTotal } = useMemo(
    () => buildVisibleRows(groups ?? [], collapsedGroupIds),
    [groups, collapsedGroupIds],
  );

  const memberCount = (groups ?? []).reduce(
    (total, group) => total + group.count,
    0,
  );

  const windowChannelId = store?.channelId;
  const listReachable = inSheet || app.chatPanels.spaces !== "channels";

  useEffect(() => {
    if (!spaceId || !listReachable) return;
    app.gateway.ensureMemberList(spaceId, channelId);
  }, [spaceId, channelId, windowChannelId, listReachable, app.gateway]);

  useEffect(() => {
    if (!debounceTimerRef.current) return;
    clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = null;
  }, [channelId]);

  useEffect(
    () => () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    },
    [],
  );

  const toggleGroup = useCallback(
    (groupId: string) => {
      setCollapsedGroups((previous) => {
        const nextIds = new Set<string>(
          previous.channelId === channelId ? previous.groupIds : undefined,
        );
        if (nextIds.has(groupId)) nextIds.delete(groupId);
        else nextIds.add(groupId);
        return { channelId, groupIds: nextIds };
      });
    },
    [channelId],
  );

  const openMemberActions = useCallback(
    (userId: string) => {
      if (!space) return;
      const member = space.members.peek(userId);
      if (!member?.user) return;
      openUserActions({ user: member.user, space, member });
    },
    [space, openUserActions],
  );

  const openMemberProfile = useCallback(
    (userId: string) => {
      const member = space?.members.peek(userId);
      if (!member?.user) return;
      openUserProfile(member.user, member);
    },
    [space, openUserProfile],
  );

  const latestViewChangeRef = useLatestRef(
    (viewableItems: ViewToken<VisibleRow>[]) => {
      if (!spaceId) return;
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        app.gateway.subscribeMemberList(
          spaceId,
          channelId,
          chunksForViewable(viewableItems, absoluteTotal),
        );
      }, WINDOW_DEBOUNCE_MS);
    },
  );

  const handleViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<VisibleRow>[] }) => {
      latestViewChangeRef.current(viewableItems);
    },
    [latestViewChangeRef],
  );

  const renderItem = useCallback(
    ({
      item,
      extraData,
    }: {
      item: VisibleRow;
      extraData?: (MemberListWindowRow | undefined)[];
    }) => {
      if (item.kind === "header") {
        const name = store?.groupName(item.group) ?? item.group.name;
        return (
          <ListSectionHeader
            name={name}
            roleName={
              item.group.id === "online" || item.group.id === "offline"
                ? null
                : item.group.name
            }
            spaceId={space?.id}
            count={item.group.count}
            open={item.open}
            onToggle={() => toggleGroup(item.group.id)}
          />
        );
      }

      const listRow = extraData?.[item.absoluteIndex];

      return (
        <Box style={{ paddingHorizontal: 8, paddingBottom: ROW_GAP }}>
          {listRow?.type === "member" ? (
            <MemberListItem
              member={listRow.member}
              space={space}
              channelId={channelId}
              isOwner={listRow.member.userId === space?.ownerId}
              onOpenActions={openMemberActions}
              onOpenProfile={openMemberProfile}
            />
          ) : (
            <MemberRowSkeleton index={item.absoluteIndex} />
          )}
        </Box>
      );
    },
    [
      store,
      space,
      channelId,
      toggleGroup,
      openMemberActions,
      openMemberProfile,
    ],
  );

  const contentBottomPadding = 24 + (inSheet ? 0 : insets.bottom);

  const memberRows = !storeMatchesChannel ? (
    <MemberListPlaceholder />
  ) : visibleRows.length === 0 ? (
    <Typography
      level="body-sm"
      textColor="muted"
      style={{ textAlign: "center", padding: 24, flex: 1 }}
    >
      {t("noMembersToShow")}
    </Typography>
  ) : (
    <View style={{ flex: 1, minHeight: 0 }}>
      <FlashList
        key={channelId}
        data={visibleRows}
        extraData={rows}
        renderItem={renderItem}
        keyExtractor={(row) =>
          row.kind === "header"
            ? `header-${row.group.id}`
            : `row-${row.absoluteIndex}`
        }
        getItemType={(row) => row.kind}
        onViewableItemsChanged={handleViewableItemsChanged}
        drawDistance={400}
        contentContainerStyle={{ paddingBottom: contentBottomPadding }}
      />
    </View>
  );

  if (inSheet) {
    return <SheetPage scrollable={false}>{memberRows}</SheetPage>;
  }

  return (
    <Screen
      surfaceRole={hasWallpaper ? "chrome" : undefined}
      elevation={hasWallpaper ? 0 : undefined}
      style={{
        flexDirection: "column",
        width: "100%",
        flex: 1,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
      }}
    >
      <ScreenHeader
        elevation={hasWallpaper ? 0 : undefined}
        style={{
          borderLeftWidth: 0,
          borderRightWidth: 0,
          borderTopWidth: 0,
          ...(hasWallpaper ? { backgroundColor: "transparent" } : null),
        }}
      >
        <MembersPanelBackButton />
        <View
          ref={membersFocusTarget}
          accessible
          accessibilityRole="header"
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: "row",
            alignItems: "center",
            gap: scaledLayoutSize(8, fontScale, 1.25),
          }}
        >
          <UsersIcon
            weight="fill"
            size={headerIconSize}
            color={theme.typography.colors.primary}
          />
          <Typography level="title-sm" weight={700} numberOfLines={1}>
            {t("mentions.members")}
          </Typography>
          {storeMatchesChannel ? (
            <Typography level="body-sm" textColor="muted" numberOfLines={1}>
              {String(memberCount)}
            </Typography>
          ) : null}
        </View>
      </ScreenHeader>

      {memberRows}
    </Screen>
  );
});

export function useMemberListSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (channel: Channel) =>
      show(<MemberListPanel channel={channel} inSheet />, {
        key: `member-list-${channel.id}`,
        title: t("mentions.members"),
        subtitleNode: (
          <ChannelName
            hash
            name={channel.name}
            spaceId={channel.spaceId}
            level="body-xs"
            textColor="muted"
          />
        ),
        size: "tall",
      }),
    [show, t],
  );
}
