import { useAppStore } from "@hooks/useStores";
import { useSheet } from "@hooks/useSheet";
import {
  isSheetAllowedDuringSpaceLockdown,
  notifySpaceLockdownBlocked,
} from "@utils/spaceLockdown";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";

export const SpaceLockdownGuard = observer(() => {
  const app = useAppStore();
  const sheet = useSheet();
  const space = app.spaces.active;
  const isLockedDown = space?.isInLockdown ?? false;

  useEffect(() => {
    if (!isLockedDown) return;

    notifySpaceLockdownBlocked(app.toasts, true);

    const hasBlockedSheet = sheet
      .openKeys()
      .some((key) => !isSheetAllowedDuringSpaceLockdown(key));
    if (hasBlockedSheet) void sheet.close();
  }, [isLockedDown, space?.id]);

  return null;
});
