import type { ColorLike } from "@mutualzz/ui-core";
import { RoleName } from "@components/Role/RoleName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { Button } from "@components/Button";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { RoleHierarchyAssignLock } from "@components/SpaceSettings/RoleHierarchyLock";
import {
  canGiveRole,
  getHierarchyContext,
} from "@components/SpaceSettings/roleHierarchy.utils";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheetPage } from "@hooks/useSheet";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

const ROLE_DOT_SIZE = 12;

interface UserRolesPageProps {
  space: Space;
  member: SpaceMember;
}

export const UserRolesPage = observer(
  ({ space, member: initialMember }: UserRolesPageProps) => {
    const page = useSheetPage();
    const { navigate } = useAppNavigation();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const { t: tSpace } = useTranslation("space");
    const [error, setError] = useState<string | null>(null);
    const member = space.members.peek(initialMember.userId) ?? initialMember;
    const me = space.members.me;
    const canManageRoles = me?.canManageMember(member, "ManageRoles") ?? false;
    const hierarchyContext = getHierarchyContext(space, me);
    const allRoles = space.roles.byHierarchy;

    const manageableRoles = canManageRoles
      ? allRoles.filter((role) => canGiveRole(hierarchyContext, role))
      : [];
    const lockedMemberRoles = canManageRoles
      ? allRoles.filter(
          (role) =>
            member.roles.has(role.id) && !canGiveRole(hierarchyContext, role),
        )
      : [];
    const assignedRoles = allRoles.filter((role) => member.roles.has(role.id));
    const visibleRoleCount = manageableRoles.length + lockedMemberRoles.length;

    const { mutate: toggleRole, isPending: togglingRole } = useMutation({
      mutationKey: ["toggle-member-role", member.id],
      mutationFn: async (role: Role) => {
        if (!canManageRoles) {
          throw new Error(tSpace("roles.hierarchy.cantManageMember"));
        }
        if (!canGiveRole(hierarchyContext, role)) {
          throw new Error(tSpace("roles.hierarchy.cantAssign"));
        }
        if (member.roles.has(role.id)) return member.removeRole(role);
        return member.addRole(role);
      },
      onMutate: () => setError(null),
      onError: (requestError) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : tSpace("roles.hierarchy.failedUpdateRole"),
        ),
    });

    const { mutate: createRole, isPending: creatingRole } = useMutation({
      mutationKey: ["create-role", space.id],
      mutationFn: () => space.roles.create(),
      onSuccess: async (role) => {
        if (!role) return;
        space.roles.add(role);
        await page.close();
        navigate(`/(tabs)/spaces/${space.id}/settings/roles`);
      },
    });

    const renderRoleDot = (role: Role) => (
      <Box
        style={[
          styles.roleDot,
          { backgroundColor: role.color || theme.typography.colors.muted },
        ]}
      />
    );

    const renderRoleRow = (role: Role, locked: boolean) => (
      <SheetRow
        key={role.id}
        label={markdownToPlainText(role.name)}
        labelNode={
          <RoleName
            name={role.name}
            spaceId={role.spaceId}
            textColor={role.color as ColorLike}
          />
        }
        start={renderRoleDot(role)}
        selectionRole={canManageRoles && !locked ? "checkbox" : undefined}
        checked={
          canManageRoles && !locked ? member.roles.has(role.id) : undefined
        }
        end={
          locked ? (
            <RoleHierarchyAssignLock
              size={14}
              label={role.botUserId ? tSpace("roles.botRole") : undefined}
            />
          ) : undefined
        }
        disabled={togglingRole || locked}
        onPress={canManageRoles && !locked ? () => toggleRole(role) : undefined}
      />
    );

    const renderEmpty = () => (
      <Box style={styles.empty}>
        <Typography level="body-sm" textColor="muted">
          {canManageRoles
            ? t("contextMenu.noRolesToAssign")
            : t("contextMenu.noRolesAssigned")}
        </Typography>
        {canManageRoles ? (
          <Button
            style={{ alignSelf: "center" }}
            color="info"
            size="sm"
            disabled={creatingRole}
            onPress={() => createRole()}
          >
            {t("contextMenu.createRole")}
          </Button>
        ) : null}
      </Box>
    );

    const isEmpty = canManageRoles
      ? visibleRoleCount === 0
      : assignedRoles.length === 0;

    return (
      <SheetPage>
        <SheetSections>
          {error ? (
            <Typography
              level="body-sm"
              color="danger"
              variant="plain"
              accessibilityLiveRegion="polite"
            >
              {error}
            </Typography>
          ) : null}
          {isEmpty ? (
            renderEmpty()
          ) : (
            <SheetSection>
              {canManageRoles
                ? [
                    ...lockedMemberRoles.map((role) =>
                      renderRoleRow(role, true),
                    ),
                    ...manageableRoles.map((role) =>
                      renderRoleRow(role, false),
                    ),
                  ]
                : assignedRoles.map((role) => renderRoleRow(role, false))}
            </SheetSection>
          )}
        </SheetSections>
      </SheetPage>
    );
  },
);

const styles = StyleSheet.create({
  roleDot: {
    width: ROLE_DOT_SIZE,
    height: ROLE_DOT_SIZE,
    borderRadius: ROLE_DOT_SIZE / 2,
  },
  empty: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
  },
});
