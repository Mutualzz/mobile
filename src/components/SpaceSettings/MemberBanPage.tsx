import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import { InputDefault, Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { useMutation } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import { observer } from "mobx-react-lite";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const DEFAULT_DELETE_TIMEFRAME = 3600;

interface MemberBanPageProps {
  space: Space;
  member: SpaceMember;
}

interface DeleteMessageOption {
  label: string;
  value: number;
}

const buildDeleteMessageOptions = (
  t: TFunction<"space">,
): DeleteMessageOption[] => [
  { label: t("moderation.deleteMessages.dontDeleteMessages"), value: 0 },
  { label: t("moderation.deleteMessages.lastHour"), value: 3600 },
  { label: t("moderation.deleteMessages.last24Hours"), value: 86400 },
  { label: t("moderation.deleteMessages.last7Days"), value: 604800 },
  { label: t("moderation.deleteMessages.deleteAllMessages"), value: -1 },
];

interface DeleteMessagesPageProps {
  selected: number;
  onSelect: (value: number) => void;
}

function DeleteMessagesPage({ selected, onSelect }: DeleteMessagesPageProps) {
  const { t } = useTranslation("space");
  const page = useSheetPage();
  const options = useMemo(() => buildDeleteMessageOptions(t), [t]);

  return (
    <SheetPage>
      <SheetSection>
        {options.map((option) => (
          <SheetRow
            key={option.value}
            label={option.label}
            selectionRole="radio"
            checked={selected === option.value}
            onPress={() => {
              onSelect(option.value);
              page.pop();
            }}
          />
        ))}
      </SheetSection>
    </SheetPage>
  );
}

export const MemberBanPage = observer(
  ({ space, member }: MemberBanPageProps) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { t } = useTranslation("space");
    const [reason, setReason] = useState<string | null>(null);
    const [otherSelected, setOtherSelected] = useState(false);
    const [deleteMessageTimeframe, setDeleteMessageTimeframe] = useState(
      DEFAULT_DELETE_TIMEFRAME,
    );
    const [reasonError, setReasonError] = useState<string | null>(null);

    const banReasons = useMemo(
      () => [
        t("moderation.banReasons.suspicious"),
        t("moderation.banReasons.compromised"),
        t("moderation.banReasons.breakingRules"),
      ],
      [t],
    );
    const deleteMessageOptions = useMemo(
      () => buildDeleteMessageOptions(t),
      [t],
    );
    const selectedDeleteOption = deleteMessageOptions.find(
      (option) => option.value === deleteMessageTimeframe,
    );

    const { mutate: banMember, isPending } = useMutation({
      mutationKey: ["ban_member", space.id, member.id],
      mutationFn: () =>
        app.rest.put(`/spaces/${space.id}/members/${member.userId}/ban`, {
          reason,
          deleteMessageTimeframe,
        }),
      onMutate: () => setReasonError(null),
      onSuccess: () => {
        void page.close();
      },
      onError: (requestError: HttpException) => {
        const fieldError = requestError.errors?.find(
          (error) => error.path === "reason",
        );
        if (fieldError) setReasonError(fieldError.message);
      },
    });

    const openDeleteMessages = () => {
      page.push(
        <DeleteMessagesPage
          selected={deleteMessageTimeframe}
          onSelect={setDeleteMessageTimeframe}
        />,
        {
          key: `ban-delete-messages-${space.id}-${member.userId}`,
          title: t("moderation.deleteRecentMessages"),
        },
      );
    };

    return (
      <SheetConfirmPage
        confirmLabel={t("actions.ban")}
        pending={isPending}
        onConfirm={() => banMember()}
      >
        <SheetSections>
          <View style={styles.reasonGroup}>
            <SheetSection label={t("moderation.reasonForBan")}>
              {banReasons.map((banReason) => (
                <SheetRow
                  key={banReason}
                  label={banReason}
                  selectionRole="radio"
                  checked={!otherSelected && reason === banReason}
                  disabled={isPending}
                  onPress={() => {
                    setReason(banReason);
                    setOtherSelected(false);
                  }}
                />
              ))}
              <SheetRow
                label={t("moderation.banReasons.other")}
                selectionRole="radio"
                checked={otherSelected}
                disabled={isPending}
                onPress={() => {
                  setReason("");
                  setOtherSelected(true);
                }}
              />
            </SheetSection>
            {otherSelected ? (
              <InputDefault
                fullWidth
                accessibilityLabel={t("moderation.banReasons.other")}
                value={reason ?? ""}
                editable={!isPending}
                onChangeText={setReason}
              />
            ) : null}
            {reasonError ? (
              <Typography
                variant="plain"
                color="danger"
                level="body-sm"
                accessibilityLiveRegion="polite"
              >
                {reasonError}
              </Typography>
            ) : null}
          </View>
          <SheetSection label={t("moderation.deleteRecentMessages")}>
            <SheetRow
              label={selectedDeleteOption?.label ?? ""}
              accessibilityLabel={`${t("moderation.deleteRecentMessages")}, ${selectedDeleteOption?.label ?? ""}`}
              caret
              disabled={isPending}
              onPress={openDeleteMessages}
            />
          </SheetSection>
        </SheetSections>
      </SheetConfirmPage>
    );
  },
);

const styles = StyleSheet.create({
  reasonGroup: {
    gap: 8,
  },
});
