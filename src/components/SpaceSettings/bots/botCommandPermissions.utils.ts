import {
  type APICommandPermission,
  type APISpaceBotCommands,
  CommandPermissionType,
} from "@mutualzz/types";

export const ALL_COMMANDS = "all";

export const spaceBotCommandsKey = (spaceId: string, applicationId: string) => [
  "space-bot-commands",
  spaceId,
  applicationId,
];

export type PermissionDrafts = Record<string, APICommandPermission[]>;
export type PermissionTarget = Pick<APICommandPermission, "type" | "targetId">;

const isTarget = (permission: APICommandPermission, target: PermissionTarget) =>
  permission.type === target.type && permission.targetId === target.targetId;

export const savedPermissions = (
  data: APISpaceBotCommands,
  commandKey: string,
) =>
  data.permissions.find(
    ({ commandId }) => (commandId ?? ALL_COMMANDS) === commandKey,
  )?.permissions ?? [];

export const findPermission = (
  permissions: APICommandPermission[],
  target: PermissionTarget,
) => permissions.find((permission) => isTarget(permission, target));

export const setPermission = (
  permissions: APICommandPermission[],
  target: PermissionTarget,
  allow: boolean | null,
): APICommandPermission[] => {
  if (allow === null)
    return permissions.filter((permission) => !isTarget(permission, target));
  if (!findPermission(permissions, target))
    return [...permissions, { ...target, allow }];
  return permissions.map((permission) =>
    isTarget(permission, target) ? { ...permission, allow } : permission,
  );
};

export const havePermissionsChanged = (
  saved: APICommandPermission[],
  draft: APICommandPermission[],
) =>
  saved.length !== draft.length ||
  saved.some(
    (permission) =>
      findPermission(draft, permission)?.allow !== permission.allow,
  );

export const isEveryTarget = (target: PermissionTarget, spaceId: string) =>
  target.targetId === spaceId && target.type !== CommandPermissionType.Member;
