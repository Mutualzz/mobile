import { Button } from "@components/Button";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { SPACE_NICKNAME_MAX_LENGTH } from "@mutualzz/validators";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

interface Props {
  space: Space;
  member: SpaceMember;
}

export const MemberNicknamePage = observer(({ space, member }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const [nickname, setNickname] = useState(member.nickname ?? "");
  const name = member.user?.displayName ?? member.user?.username ?? "";

  const { mutate: save, isPending: saving } = useMutation({
    mutationKey: ["member-nickname", space.id, member.userId],
    mutationFn: async (nextNickname: string) => {
      const ack = await app.gateway.updateSpaceMemberProfile(
        space.id,
        { nickname: nextNickname },
        member.userId,
      );
      if (!ack.ok) throw new Error(ack.message);
      return ack;
    },
    onSuccess: () => {
      app.toasts.success(t("spaceProfile.nicknameChanged", { name }));
      page.pop();
    },
    onError: (error) =>
      app.toasts.error(
        error instanceof Error && error.message
          ? error.message
          : t("spaceProfile.failed"),
      ),
  });

  return (
    <SheetPage
      scrollable={false}
      footer={
        <View style={styles.footer}>
          {member.nickname ? (
            <Button
              color="neutral"
              variant="soft"
              fullWidth
              disabled={saving}
              onPress={() => save("")}
            >
              {t("spaceProfile.resetNickname")}
            </Button>
          ) : null}
          <Button
            color="primary"
            variant="solid"
            fullWidth
            disabled={saving}
            onPress={() => save(nickname.trim())}
          >
            {t("spaceProfile.save")}
          </Button>
        </View>
      }
    >
      <View style={styles.body}>
        <SheetField
          label={t("spaceProfile.nickname")}
          value={nickname}
          onChangeText={setNickname}
          maxLength={SPACE_NICKNAME_MAX_LENGTH}
          placeholder={member.user?.displayName ?? ""}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => save(nickname.trim())}
        />
      </View>
    </SheetPage>
  );
});

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  footer: {
    gap: 8,
    paddingHorizontal: 16,
  },
});
