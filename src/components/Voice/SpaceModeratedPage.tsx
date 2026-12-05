import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { Typography } from "@mutualzz/ui-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export type SpaceModeratedType = "muted" | "deafened";

export const SpaceModeratedPage = ({ type }: { type: SpaceModeratedType }) => {
  const { t } = useTranslation("chat");
  const page = useSheetPage();

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("voice.spaceModerated.dismiss")}
          onPress={page.pop}
        />
      }
    >
      <Typography level="body-sm">
        {type === "muted"
          ? t("voice.spaceModerated.mutedBody")
          : t("voice.spaceModerated.deafenedBody")}
      </Typography>
    </SheetPage>
  );
};

export function useSpaceModeratedPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (type: SpaceModeratedType) => {
      push(<SpaceModeratedPage type={type} />, {
        key: `space-${type}`,
        title:
          type === "muted"
            ? t("voice.spaceModerated.mutedTitle")
            : t("voice.spaceModerated.deafenedTitle"),
      });
    },
    [push, t],
  );
}
