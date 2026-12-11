import { RoleName } from "@components/Role/RoleName";
import { RoleIcon } from "@components/Role/RoleIcon";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { getMemberRoles } from "@components/Profile/canvas/profileBlockData.utils";
import { ProfileScrim } from "@components/Profile/shared/ProfileScrim";
import {
  canAssignRole,
  getHierarchyContext,
} from "@components/SpaceSettings/roleHierarchy.utils";
import { UserRolesPage } from "@components/User/UserRolesPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatColor, type ColorLike } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { CaretLeftIcon, PlusIcon, XIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

interface Props {
  member: SpaceMember;
  max?: number;
}

export const UserRolesCard = observer(({ member, max = 6 }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("chat");
  const { t: tSpace } = useTranslation("space");
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const space = member.space;
  const me = space?.members.me;
  const roles = getMemberRoles(member, Infinity);
  const canManageRoles = me?.canManageMember(member, "ManageRoles") ?? false;
  const hierarchyContext =
    canManageRoles && space && me ? getHierarchyContext(space, me) : null;
  const canEditRole = (role: Role) =>
    !!hierarchyContext && canAssignRole(hierarchyContext, role);

  const { mutate: removeRole, isPending: removing } = useMutation({
    mutationKey: ["profile-sheet-member-role", member.spaceId, member.userId],
    mutationFn: async (role: Role) => {
      if (!canManageRoles)
        throw new Error(tSpace("roles.hierarchy.cantManageMember"));
      if (!canEditRole(role))
        throw new Error(tSpace("roles.hierarchy.cantAssign"));
      return member.removeRole(role);
    },
    onError: (error) =>
      app.toasts.error(
        error instanceof Error
          ? error.message
          : tSpace("roles.hierarchy.failedUpdateRole"),
      ),
  });

  if (!space || (roles.length === 0 && !canManageRoles)) return null;

  const overflowing = roles.length > max;
  const visibleRoles =
    overflowing && !expanded ? roles.slice(0, max - 1) : roles;
  const hiddenCount = overflowing ? roles.length - (max - 1) : 0;
  const chipBackground = formatColor(theme.colors.neutral, {
    format: "hexa",
    alpha: 15,
  });
  const roleColor = (role: Role) => String(role.color || theme.colors.neutral);
  const mutedColor = String(theme.typography.colors.muted);

  const openRolesPage = () =>
    page.push(<UserRolesPage space={space} member={member} />, {
      key: `user-roles-${space.id}-${member.userId}`,
      title: t("contextMenu.roles"),
      subtitle: member.displayName,
    });

  return (
    <ProfileScrim>
      <Typography
        level="body-xs"
        weight={700}
        textColor="muted"
        style={styles.title}
      >
        {t("contextMenu.roles")}
      </Typography>
      <View
        accessibilityRole="list"
        accessibilityLabel={t("contextMenu.roles")}
        style={styles.list}
      >
        {visibleRoles.map((role) => {
          const removable = canEditRole(role);

          return (
            <View
              key={role.id}
              style={[styles.chip, { borderColor: roleColor(role) }]}
            >
              {removable ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("profilePopout.removeRole", {
                    role: markdownToPlainText(role.name),
                  })}
                  disabled={removing}
                  hitSlop={8}
                  onPress={() => removeRole(role)}
                  style={[
                    styles.dot,
                    styles.removeDot,
                    { backgroundColor: roleColor(role) },
                  ]}
                >
                  <XIcon
                    size={8}
                    weight="bold"
                    color={String(theme.colors.background)}
                  />
                </Pressable>
              ) : (
                <View
                  style={[styles.dot, { backgroundColor: roleColor(role) }]}
                />
              )}
              <RoleIcon role={role} respectSetting={false} size={16} />
              <RoleName
                name={role.name}
                spaceId={role.spaceId}
                textColor={role.color as ColorLike}
                level="body-xs"
                textStyle={{ fontWeight: "600" }}
              />
            </View>
          );
        })}
        {overflowing ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            accessibilityLabel={
              expanded
                ? t("profilePopout.showFewerRoles")
                : t("profilePopout.moreRoles", { count: hiddenCount })
            }
            hitSlop={4}
            onPress={() => setExpanded((current) => !current)}
            style={[styles.button, { backgroundColor: chipBackground }]}
          >
            {expanded ? (
              <CaretLeftIcon size={12} weight="bold" color={mutedColor} />
            ) : (
              <Typography level="body-xs" weight={600} textColor="muted">
                +{hiddenCount}
              </Typography>
            )}
          </Pressable>
        ) : null}
        {canManageRoles ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("profilePopout.addRole")}
            hitSlop={4}
            onPress={openRolesPage}
            style={[styles.button, { backgroundColor: chipBackground }]}
          >
            <PlusIcon size={12} weight="bold" color={mutedColor} />
          </Pressable>
        ) : null}
      </View>
    </ProfileScrim>
  );
});

const styles = StyleSheet.create({
  title: {
    marginBottom: 6,
  },
  list: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  removeDot: {
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    minWidth: 24,
    minHeight: 22,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
});
