import { useAppStore } from "@hooks/useStores";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

interface ConfirmDeleteOptions {
  title: string;
  description: string;
  onConfirm: () => unknown;
}

export const useConfirmDelete = () => {
  const app = useAppStore();
  const { t } = useTranslation("common");

  return useCallback(
    async ({ title, description, onConfirm }: ConfirmDeleteOptions) => {
      if (app.confirmDeletes) {
        const confirmed = await app.dialogs.confirm({
          title,
          description,
          confirmLabel: t("delete"),
          danger: true,
        });
        if (!confirmed) return;
      }

      await Promise.resolve(onConfirm()).catch(() => undefined);
    },
    [app, t],
  );
};
