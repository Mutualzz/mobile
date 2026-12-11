import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export const useCosmeticCreatorGuards = () => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.cosmeticCreator;

  const guard = useCallback(
    async (action: () => unknown) => {
      if (creator.isDirty) {
        const confirmed = await app.dialogs.confirm({
          title: t("profile.editor.leaveTitle"),
          description: t("profile.editor.leaveDescription"),
          confirmLabel: t("profile.editor.leaveConfirm"),
          cancelLabel: t("profile.editor.keepEditing"),
          danger: true,
        });
        if (!confirmed) return;
      }
      await action();
    },
    [app, creator, t],
  );

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      try {
        await action();
      } catch (error) {
        app.toasts.error(
          formatRestError(error, t("cosmeticCreator.actionFailed")),
        );
      }
    },
    [app, t],
  );

  return { guard, run };
};
