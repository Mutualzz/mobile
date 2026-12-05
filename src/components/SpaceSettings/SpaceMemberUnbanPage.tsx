import { Button } from "@components/Button";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import type { SpaceBan } from "@stores/objects/SpaceBan";
import { useMutation } from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const ENTITY_AVATAR_SIZE = 40;
const BANNED_BY_AVATAR_SIZE = 20;

const SpaceMemberUnbanPage = observer(
  ({ ban, space }: { ban: SpaceBan; space: Space }) => {
    const { t } = useTranslation("space");
    const { t: tSettings } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const page = useSheetPage();

    const {
      mutate: revokeBan,
      isPending,
      error,
    } = useMutation({
      mutationKey: [ban.userId, "revoke"],
      mutationFn: () =>
        app.rest.delete(`/spaces/${space.id}/members/${ban.userId}/unban`),
      onSuccess: () => {
        space.removeBan(ban.userId);
        app.toasts.success(
          t("bans.unbanSuccess", { name: ban.user?.displayName ?? "" }),
        );
        void page.close();
      },
    });

    useEffect(() => {
      page.setDismissible(!isPending);
    }, [isPending, page]);

    return (
      <SheetPage
        footer={
          <View style={styles.footerRow}>
            <Button
              color="danger"
              variant="soft"
              expand
              disabled={isPending}
              onPress={() => revokeBan()}
            >
              {isPending ? t("actions.unbanning") : t("actions.revokeBan")}
            </Button>
            <Button
              color="primary"
              variant="solid"
              expand
              disabled={isPending}
              onPress={() => void page.close()}
            >
              {tSettings("profile.done")}
            </Button>
          </View>
        }
      >
        <SheetSections>
          <SheetSection>
            <SheetRow
              label={t("bans.reason")}
              description={ban.reason || t("bans.noReason")}
            />
            <SheetRow
              label={t("bans.bannedBy")}
              end={
                <View style={styles.bannedBy}>
                  <UserAvatar
                    user={ban.bannedBy}
                    size={BANNED_BY_AVATAR_SIZE}
                  />
                  <Typography level="body-sm" truncate="single">
                    {ban.bannedBy?.displayName ?? ban.bannedById}
                  </Typography>
                </View>
              }
            />
            <SheetRow
              label={t("bans.bannedAt")}
              end={
                <Typography level="body-sm" textColor="muted">
                  {dayjs(ban.createdAt).fromNow()}
                </Typography>
              }
            />
          </SheetSection>
          {error ? (
            <Typography level="body-sm" color="danger" variant="plain">
              {formatRestError(error, tCommon("errors.unknown"))}
            </Typography>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);

export function useSpaceMemberUnbanSheet() {
  const { show } = useSheet();

  return useCallback(
    (ban: SpaceBan, space: Space) =>
      show(<SpaceMemberUnbanPage ban={ban} space={space} />, {
        key: `space-ban-${ban.userId}`,
        header: "entity",
        entity: {
          avatar: <UserAvatar user={ban.user} size={ENTITY_AVATAR_SIZE} />,
          name: ban.user?.displayName ?? ban.userId,
          detail: ban.user ? `@${ban.user.username}` : undefined,
        },
      }),
    [show],
  );
}

const styles = StyleSheet.create({
  footerRow: {
    flexDirection: "row",
    gap: 8,
  },
  bannedBy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 180,
  },
});
