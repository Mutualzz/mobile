import type { PermissionFlag } from "@mutualzz/bitfield";
import { spacePermissionGroups } from "@mutualzz/i18n";
import type { TFunction } from "i18next";

const permissionLabelKeys = new Map(
  spacePermissionGroups.flatMap((group) =>
    group.items.map((item) => [item.flag, item.labelKey] as const),
  ),
);

export const permissionLabel = (
  flag: PermissionFlag,
  t: TFunction<"space">,
) => {
  const labelKey = permissionLabelKeys.get(flag);
  return labelKey ? t(labelKey) : flag;
};
