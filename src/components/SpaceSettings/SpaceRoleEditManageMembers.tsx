import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { ListSkeleton } from "@components/Skeletons/ListRowSkeleton";
import { useRoleAddMembersSheet } from "@components/SpaceSettings/RoleAddMembersPage";
import {
  invalidateRoleMembers,
  roleMembersKey,
} from "@components/SpaceSettings/roleMembers";
import { SettingsCard } from "@components/UserSettings/SettingsField";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import { ROLE_MEMBERS_PAGE_SIZE } from "@mutualzz/validators";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import type { FetchedSpaceMember } from "@stores/SpaceMember.store";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { MagnifyingGlassIcon, XIcon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, View } from "react-native";

interface Props {
  space: Space;
  role: Role;
  canEdit: boolean;
}

interface RoleMembersPage {
  members: FetchedSpaceMember[];
  hasMore: boolean;
}

interface RoleMemberRowProps {
  space: Space;
  role: Role;
  canEdit: boolean;
  userId: string;
  first: boolean;
}

const SEARCH_DELAY_MS = 300;
const MAX_QUERY_LENGTH = 32;

const RoleMemberRow = observer(
  ({ space, role, canEdit, userId, first }: RoleMemberRowProps) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const { theme } = useTheme();
    const queryClient = useQueryClient();
    const member = space.members.get(userId);
    const canRemove =
      canEdit &&
      !!member &&
      !!space.members.me?.canManageMember(member, "ManageRoles");

    const { mutate: removeMember, isPending } = useMutation({
      mutationKey: ["remove-role-member", role.id, userId],
      mutationFn: async () => member?.removeRole(role),
      onError: () => app.toasts.error(t("roles.members.removeFailed")),
      onSettled: () => invalidateRoleMembers(queryClient, space.id, role.id),
    });

    return (
      <View
        style={[
          styles.memberRow,
          !first && {
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: formatColor(theme.typography.colors.primary, {
              alpha: 10,
              format: "hexa",
            }),
          },
        ]}
      >
        {member ? (
          <Box style={styles.memberInfo}>
            <UserAvatar user={member.user} size={36} />
            <Box style={styles.memberText}>
              <Typography level="body-md" weight={500} truncate="single">
                {member.displayName}
              </Typography>
              <Typography level="body-xs" textColor="muted" truncate="single">
                @{member.user?.username}
              </Typography>
            </Box>
          </Box>
        ) : (
          <Box style={styles.memberInfo} />
        )}
        {canRemove ? (
          <IconButton
            size="sm"
            variant="plain"
            color="danger"
            accessibilityLabel={t("roles.members.removeFromRole")}
            disabled={isPending}
            onPress={() => removeMember()}
          >
            <XIcon weight="bold" />
          </IconButton>
        ) : null}
      </View>
    );
  },
);

export const SpaceRoleEditManageMembers = observer(
  ({ space, role, canEdit }: Props) => {
    const { t } = useTranslation("space");
    const { t: tChat } = useTranslation("chat");
    const app = useAppStore();
    const openAddMembers = useRoleAddMembersSheet();
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");

    useEffect(() => {
      const timer = setTimeout(
        () => setSearch(searchInput.trim().slice(0, MAX_QUERY_LENGTH).trim()),
        SEARCH_DELAY_MS,
      );
      return () => clearTimeout(timer);
    }, [searchInput]);

    const membersQuery = useInfiniteQuery({
      queryKey: [...roleMembersKey(space.id, role.id), search],
      queryFn: async ({ pageParam }) => {
        const page = await app.rest.get<RoleMembersPage>(
          `/spaces/${space.id}/roles/${role.id}/members`,
          { offset: pageParam, ...(search ? { q: search } : {}) },
        );

        space.members.receive(page.members);
        return {
          userIds: page.members.map((member) => member.userId),
          hasMore: page.hasMore,
        };
      },
      initialPageParam: 0,
      getNextPageParam: (lastPage, _pages, lastOffset) =>
        lastPage.hasMore ? lastOffset + ROLE_MEMBERS_PAGE_SIZE : undefined,
    });

    const userIds = [
      ...new Set(membersQuery.data?.pages.flatMap((page) => page.userIds)),
    ].filter(
      (userId) => space.members.peek(userId)?.roles.has(role.id) ?? true,
    );

    const emptyLabel = search
      ? t("roles.members.emptySearch")
      : t("roles.members.emptyAssigned");

    const loadMore = () => {
      if (membersQuery.hasNextPage && !membersQuery.isFetchingNextPage)
        void membersQuery.fetchNextPage();
    };

    const listHeader = (
      <Box style={styles.toolbar}>
        <Box style={styles.search}>
          <InputDefault
            fullWidth
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder={t("roles.members.searchPlaceholder")}
            accessibilityLabel={t("roles.members.searchPlaceholder")}
            startDecorator={<MagnifyingGlassIcon size={16} />}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
        </Box>
        {canEdit ? (
          <Button onPress={() => openAddMembers(role)}>
            {t("actions.addMembers")}
          </Button>
        ) : null}
      </Box>
    );

    return (
      <FlatList
        data={userIds}
        keyExtractor={(userId) => userId}
        style={styles.list}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <SettingsCard style={styles.emptyCard}>
            {membersQuery.isLoading ? (
              <ListSkeleton
                label={tChat("loading")}
                count={4}
                leading="avatar"
              />
            ) : (
              <Typography
                level="body-sm"
                textColor="muted"
                style={styles.empty}
              >
                {membersQuery.error?.message ?? emptyLabel}
              </Typography>
            )}
          </SettingsCard>
        }
        renderItem={({ item: userId, index }) => (
          <SettingsCard
            gap={0}
            style={[
              styles.rowCard,
              index === 0 && styles.rowCardFirst,
              index === userIds.length - 1 && styles.rowCardLast,
            ]}
          >
            <RoleMemberRow
              space={space}
              role={role}
              canEdit={canEdit}
              userId={userId}
              first={index === 0}
            />
          </SettingsCard>
        )}
      />
    );
  },
);

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  search: {
    flex: 1,
    minWidth: 0,
  },
  emptyCard: {
    paddingVertical: 8,
  },
  empty: {
    textAlign: "center",
    paddingVertical: 24,
  },
  rowCard: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderRadius: 0,
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  rowCardFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingTop: 4,
  },
  rowCardLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    paddingBottom: 4,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 52,
  },
  memberInfo: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  memberText: {
    flex: 1,
    minWidth: 0,
  },
});
