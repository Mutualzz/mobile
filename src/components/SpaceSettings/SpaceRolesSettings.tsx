import { RoleIcon } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { Button } from "@components/Button";
import { ReorderableVerticalList } from "@components/Reorder/ReorderableVerticalList";
import { RoleHierarchyLock } from "@components/SpaceSettings/RoleHierarchyLock";
import { useRoleMemberCounts } from "@components/SpaceSettings/roleMembers";
import {
  canAssignRole,
  filterRoles,
  getHierarchyContext,
  reorderRoleInHierarchy,
  splitRolesByHierarchy,
} from "@components/SpaceSettings/roleHierarchy.utils";
import {
  SettingsCard,
  SettingsScroll,
} from "@components/UserSettings/SettingsField";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { formatColor } from "@mutualzz/ui-core";
import { Box, InputDefault, Typography, useTheme } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import {
  CaretRightIcon,
  MagnifyingGlassIcon,
  ShieldIcon,
  UserIcon,
  UsersFourIcon,
} from "phosphor-react-native";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

const ROW_INSET = 12;
const LEADING_WIDTH = 24;

interface RoleRowProps {
  space: Space;
  role: Role;
  memberCount?: number;
  leading?: ReactNode;
  showLeadingSlot?: boolean;
  first?: boolean;
  canDelete: boolean;
}

export const RoleRow = observer(
  ({
    space,
    role,
    memberCount,
    leading,
    showLeadingSlot = true,
    first,
    canDelete,
  }: RoleRowProps) => {
    const { t } = useTranslation("space");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const { theme } = useTheme();
    const { navigate } = useAppNavigation();
    const isEveryone = role.id === space.id;
    const mutedColor = theme.typography.colors.muted;

    const openRole = () =>
      navigate(`/(tabs)/spaces/${space.id}/settings/roles/${role.id}`);

    const confirmDelete = async () => {
      const confirmed = await app.dialogs.confirm({
        title: t("roles.delete.title"),
        description: t("roles.delete.confirm", {
          name: markdownToPlainText(role.name),
        }),
        confirmLabel: t("actions.deleteRole"),
        danger: true,
      });
      if (!confirmed) return;

      try {
        await role.delete();
      } catch (error) {
        app.toasts.error(formatRestError(error, tCommon("errors.unknown")));
      }
    };

    return (
      <View style={[styles.row, showLeadingSlot && { paddingLeft: ROW_INSET }]}>
        {showLeadingSlot ? <View style={styles.leading}>{leading}</View> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isEveryone
              ? t("roles.defaultPermissions")
              : markdownToPlainText(role.name)
          }
          onPress={openRole}
          onLongPress={canDelete ? () => void confirmDelete() : undefined}
          style={({ pressed }) => [
            styles.rowButton,
            !first && {
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: formatColor(theme.typography.colors.primary, {
                alpha: 10,
                format: "hexa",
              }),
            },
            pressed && {
              backgroundColor: formatColor(theme.typography.colors.primary, {
                alpha: 6,
                format: "hexa",
              }),
            },
          ]}
        >
          {isEveryone ? (
            <UsersFourIcon
              weight="fill"
              size={18}
              color={formatColor(theme.typography.colors.primary)}
            />
          ) : (
            <ShieldIcon weight="fill" size={18} color={role.color} />
          )}
          <Box style={styles.rowText}>
            {isEveryone ? (
              <Typography level="body-md" weight={700} truncate="single">
                {t("roles.defaultPermissions")}
              </Typography>
            ) : (
              <Box style={styles.roleNameRow}>
                <RoleIcon role={role} respectSetting={false} />
                <RoleName
                  name={role.name}
                  spaceId={role.spaceId}
                  nameStyle={role.nameStyle}
                  level="body-md"
                  textStyle={{ fontWeight: "700" }}
                />
              </Box>
            )}
            {isEveryone ? (
              <Typography level="body-xs" textColor="muted">
                {t("roles.everyoneSubtitle")}
              </Typography>
            ) : null}
          </Box>
          {!isEveryone && memberCount !== undefined ? (
            <View
              style={styles.count}
              accessibilityRole="image"
              accessibilityLabel={t("roles.memberCount", {
                count: memberCount,
              })}
            >
              <Typography level="body-sm" textColor="muted">
                {memberCount}
              </Typography>
              <UserIcon size={14} color={mutedColor} />
            </View>
          ) : null}
          <CaretRightIcon size={14} color={mutedColor} />
        </Pressable>
      </View>
    );
  },
);

export const SpaceRolesSettings = observer(({ space }: { space: Space }) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [reordering, setReordering] = useState(false);
  const { data: memberCounts } = useRoleMemberCounts(space.id);

  const hierarchyContext = getHierarchyContext(space, space.members.me);
  const { fixedRoles, reorderableRoles } = splitRolesByHierarchy(
    space.roles.byHierarchy.filter((role) => role.id !== space.id),
    hierarchyContext,
  );
  const isSearching = search.trim() !== "";
  const visibleFixedRoles = filterRoles(fixedRoles, search);
  const visibleReorderableRoles = filterRoles(reorderableRoles, search);
  const hasVisibleRoles =
    visibleFixedRoles.length + visibleReorderableRoles.length > 0;
  const canDragRoles =
    hierarchyContext.canReorder &&
    !isSearching &&
    !reordering &&
    visibleReorderableRoles.length > 1;
  const everyoneRole = space.roles.everyone;

  const memberCountOf = (role: Role) =>
    memberCounts ? (memberCounts[role.id] ?? 0) : undefined;

  const canDelete = (role: Role) =>
    role.id !== space.id &&
    !role.botUserId &&
    hierarchyContext.canManageRoles &&
    canAssignRole(hierarchyContext, role);

  const createRole = async () => {
    setCreating(true);
    try {
      const created = await space.roles.create();
      if (!created) return;
      const role = space.roles.add(created);
      navigate(`/(tabs)/spaces/${space.id}/settings/roles/${role.id}`);
    } catch (error) {
      app.toasts.error(formatRestError(error, tCommon("errors.unknown")));
    } finally {
      setCreating(false);
    }
  };

  const reorderRoles = async (fromIndex: number, toIndex: number) => {
    setReordering(true);
    try {
      const result = await reorderRoleInHierarchy(space, fromIndex, toIndex);
      if (result === "denied")
        app.toasts.error(t("roles.hierarchy.cantReorder"));
    } catch {
      app.toasts.error(t("roles.hierarchy.failedReorder"));
    } finally {
      setReordering(false);
    }
  };

  const rowProps = (role: Role, first: boolean) => ({
    space,
    role,
    first,
    memberCount: memberCountOf(role),
    canDelete: canDelete(role),
  });

  return (
    <SettingsScroll>
      <Box style={styles.toolbar}>
        <Box style={styles.search}>
          <InputDefault
            fullWidth
            value={search}
            onChangeText={setSearch}
            placeholder={t("roles.searchPlaceholder")}
            accessibilityLabel={t("roles.searchPlaceholder")}
            startDecorator={<MagnifyingGlassIcon size={16} />}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
        </Box>
        <Button disabled={creating} onPress={() => void createRole()}>
          {t("actions.createRole")}
        </Button>
      </Box>

      {hierarchyContext.canReorder ? (
        <Typography level="body-xs" textColor="muted">
          {t("roles.hierarchyHint")}
        </Typography>
      ) : null}

      <SettingsCard gap={0} style={styles.card}>
        {!hasVisibleRoles ? (
          <Typography level="body-sm" textColor="muted" style={styles.empty}>
            {isSearching ? t("roles.emptySearch") : t("roles.empty")}
          </Typography>
        ) : null}

        {visibleFixedRoles.map((role, index) => (
          <RoleRow
            key={role.id}
            {...rowProps(role, index === 0)}
            leading={
              <RoleHierarchyLock
                size={14}
                label={t("roles.hierarchy.cantEditRole")}
              />
            }
          />
        ))}

        {canDragRoles ? (
          <View style={{ paddingLeft: ROW_INSET }}>
            <ReorderableVerticalList
              items={visibleReorderableRoles}
              onReorder={(fromIndex, toIndex) =>
                void reorderRoles(fromIndex, toIndex)
              }
              dragTarget="handle"
              rowGap={0}
              estimatedRowHeight={52}
              renderItem={(role: Role, index: number) => (
                <RoleRow
                  {...rowProps(
                    role,
                    index === 0 && visibleFixedRoles.length === 0,
                  )}
                  showLeadingSlot={false}
                />
              )}
            />
          </View>
        ) : (
          visibleReorderableRoles.map((role, index) => (
            <RoleRow
              key={role.id}
              {...rowProps(role, index === 0 && visibleFixedRoles.length === 0)}
            />
          ))
        )}

        {everyoneRole && !isSearching ? (
          <RoleRow {...rowProps(everyoneRole, !hasVisibleRoles)} />
        ) : null}
      </SettingsCard>
    </SettingsScroll>
  );
});

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  search: {
    flex: 1,
    minWidth: 0,
  },
  card: {
    paddingVertical: 0,
    paddingHorizontal: 0,
    overflow: "hidden",
  },
  empty: {
    textAlign: "center",
    paddingVertical: 32,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  leading: {
    width: LEADING_WIDTH,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingLeft: 8,
    paddingRight: 16,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  roleNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
  },
  count: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
