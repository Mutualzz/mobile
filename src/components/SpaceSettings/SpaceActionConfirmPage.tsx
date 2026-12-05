import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheetPage } from "@hooks/useSheet";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import type { Href } from "expo-router";
import { observer } from "mobx-react-lite";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export type SpaceConfirmAction = "leave" | "delete";

interface SpaceActionConfirmPageProps {
  space: Space;
  action: SpaceConfirmAction;
}

export const SpaceActionConfirmPage = observer(
  ({ space, action }: SpaceActionConfirmPageProps) => {
    const { t } = useTranslation("space");
    const page = useSheetPage();
    const { navigate } = useAppNavigation();
    const isDelete = action === "delete";

    const { mutate: confirmAction, isPending } = useMutation({
      mutationKey: [isDelete ? "delete-space" : "leave-space", space.id],
      mutationFn: async () => {
        if (isDelete) {
          await space.delete();
          return;
        }
        await space.leave();
      },
      onSuccess: async () => {
        await page.close();
        navigate("/(tabs)/spaces" as Href, { replace: true });
      },
    });

    return (
      <SheetConfirmPage
        description={
          isDelete
            ? t("confirm.deleteSpaceBody", { name: space.name })
            : t("confirm.leaveSpaceBody", { name: space.name })
        }
        confirmLabel={
          isDelete ? t("actions.deleteSpace") : t("actions.leaveSpace")
        }
        pendingLabel={t("actions.working")}
        pending={isPending}
        onConfirm={() => confirmAction()}
      />
    );
  },
);

export function useSpaceActionConfirm() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space, action: SpaceConfirmAction) => {
      push(<SpaceActionConfirmPage space={space} action={action} />, {
        key: `space-${action}-confirm-${space.id}`,
        title:
          action === "delete"
            ? t("confirm.deleteSpaceTitle", { name: space.name })
            : t("confirm.leaveSpaceTitle", { name: space.name }),
      });
    },
    [push, t],
  );
}
