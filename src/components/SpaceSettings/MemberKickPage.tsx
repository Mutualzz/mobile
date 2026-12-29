import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetField } from "@components/Sheet/SheetField";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { useMutation } from "@tanstack/react-query";
import { isBotUser } from "@utils/botUser";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface MemberKickPageProps {
  space: Space;
  member: SpaceMember;
}

export const MemberKickPage = observer(
  ({ space, member }: MemberKickPageProps) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { t } = useTranslation("space");
    const [reason, setReason] = useState("");
    const name =
      (isBotUser(member.user)
        ? member.user?.displayName
        : member.user?.username) ?? "";

    const { mutate: kickMember, isPending } = useMutation({
      mutationKey: ["member-kick", member.id],
      mutationFn: () =>
        app.rest.post(
          `/spaces/${space.id}/members/${member.userId}/kick`,
          {},
          {},
          reason.trim()
            ? { "X-Audit-Log-Reason": encodeURIComponent(reason.trim()) }
            : {},
        ),
      onSuccess: async () => {
        await page.close();
        app.toasts.success(t("moderation.kickSuccess", { name }));
      },
    });

    return (
      <SheetConfirmPage
        description={t("moderation.kickBody", { name })}
        confirmLabel={t("actions.kick")}
        pending={isPending}
        onConfirm={() => kickMember()}
      >
        <SheetField
          label={t("moderation.reasonForKick")}
          autoCapitalize="sentences"
          value={reason}
          editable={!isPending}
          onChangeText={setReason}
        />
      </SheetConfirmPage>
    );
  },
);
