import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import type { Role } from "@stores/objects/Role";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { arrayMove } from "@utils/arrayMove";

export interface HierarchyContext {
  canManageRoles: boolean;
  actorIsOwner: boolean;
  actorIsAdmin: boolean;
  actorTopPos: number;
  canReorder: boolean;
}

export function getHierarchyContext(
  space: Space,
  me: SpaceMember | null | undefined,
): HierarchyContext {
  const actorIsOwner = space.ownerId === me?.userId;
  const actorIsAdmin = me?.hasPermission("Administrator") ?? false;
  const actorTopPos = me?.highestRole?.position ?? -1;
  const canManageRoles = me?.hasPermission("ManageRoles") ?? false;

  return {
    canManageRoles,
    actorIsOwner,
    actorIsAdmin,
    actorTopPos,
    canReorder:
      canManageRoles && (actorIsOwner || actorIsAdmin || actorTopPos > 0),
  };
}

export function canAssignRole(
  hierarchyContext: HierarchyContext,
  role: Role,
): boolean {
  if (hierarchyContext.actorIsOwner || hierarchyContext.actorIsAdmin) {
    return true;
  }

  return role.position < hierarchyContext.actorTopPos;
}

export function canGiveRole(
  hierarchyContext: HierarchyContext,
  role: Role,
): boolean {
  return !role.botUserId && canAssignRole(hierarchyContext, role);
}

export function splitRolesByHierarchy(
  all: Role[],
  hierarchyContext: HierarchyContext,
) {
  if (hierarchyContext.actorIsOwner || hierarchyContext.actorIsAdmin) {
    return { fixedRoles: [] as Role[], reorderableRoles: all };
  }

  return {
    fixedRoles: all.filter(
      (role) => role.position >= hierarchyContext.actorTopPos,
    ),
    reorderableRoles: all.filter(
      (role) => role.position < hierarchyContext.actorTopPos,
    ),
  };
}

export function getPositionCeiling(
  fixedRoles: Role[],
  reorderableCount: number,
) {
  if (fixedRoles.length === 0) return reorderableCount;

  return Math.min(...fixedRoles.map((role) => role.position)) - 1;
}

export function filterRoles(roles: Role[], search: string) {
  const query = search.trim().toLowerCase();
  if (!query) return roles;

  return roles.filter(
    (role) =>
      markdownToPlainText(role.name).toLowerCase().includes(query) ||
      role.id.toLowerCase().includes(query),
  );
}

export async function reorderRoleInHierarchy(
  space: Space,
  fromIndex: number,
  toIndex: number,
): Promise<"denied" | undefined> {
  if (fromIndex === toIndex) return;

  const hierarchyContext = getHierarchyContext(space, space.members.me);
  if (!hierarchyContext.canReorder) return;

  const all = space.roles.byHierarchy.filter((role) => role.id !== space.id);
  const { fixedRoles, reorderableRoles } = splitRolesByHierarchy(
    all,
    hierarchyContext,
  );
  const positionCeiling = getPositionCeiling(
    fixedRoles,
    reorderableRoles.length,
  );

  if (fromIndex < 0 || fromIndex >= reorderableRoles.length) return;
  if (toIndex < 0 || toIndex >= reorderableRoles.length) return;

  const newOrder = arrayMove(reorderableRoles, fromIndex, toIndex);
  const movedPosition = positionCeiling - toIndex;

  if (
    !hierarchyContext.actorIsOwner &&
    !hierarchyContext.actorIsAdmin &&
    movedPosition >= hierarchyContext.actorTopPos
  ) {
    return "denied";
  }

  await space.roles.reorderRoles(newOrder, positionCeiling);
}
