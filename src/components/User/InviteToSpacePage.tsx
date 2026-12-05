import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { Snowflake } from "@mutualzz/client";
import { InviteType } from "@mutualzz/types";
import {
  Box,
  CircularProgress,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { Space } from "@stores/objects/Space";
import type { User } from "@stores/objects/User";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { PaperPlaneTiltIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

const SPACE_ICON_SIZE = 28;
const ROW_ICON_SIZE = 20;

interface InviteToSpacePageProps {
  user: User | AccountStore;
}

export const InviteToSpacePage = observer(
  ({ user }: InviteToSpacePageProps) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const [error, setError] = useState<string | null>(null);

    const invitableSpaces = app.spaces.positioned.filter(
      (space) =>
        space.members.me?.hasPermission("CreateInvites") &&
        !space.members.get(user.id),
    );

    const {
      mutate: inviteToSpace,
      isPending: invitingToSpace,
      variables: invitingSpace,
    } = useMutation({
      mutationKey: ["invite-user-to-space", user.id],
      mutationFn: async (target: Space) => {
        const invite = await target.createInvite();
        const channel = await app.channels.openDM(user.id);
        await channel.sendMessage({
          content: "",
          nonce: Snowflake.generate(),
          codedLinks: [{ type: InviteType.Space, code: invite.code }],
        });
      },
      onMutate: () => setError(null),
      onSuccess: async () => {
        await page.close();
        app.toasts.success(
          t("contextMenu.inviteSent", { displayName: user.displayName }),
        );
      },
      onError: () => setError(t("contextMenu.inviteSendFailed")),
    });

    return (
      <SheetPage>
        <SheetSections>
          {error ? (
            <Typography
              level="body-sm"
              color="danger"
              variant="plain"
              accessibilityLiveRegion="polite"
            >
              {error}
            </Typography>
          ) : null}
          {invitableSpaces.length === 0 ? (
            <Box style={styles.empty}>
              <Typography level="body-sm" textColor="muted">
                {t("contextMenu.noSpacesToInvite")}
              </Typography>
            </Box>
          ) : (
            <SheetSection>
              {invitableSpaces.map((space) => (
                <SheetRow
                  key={space.id}
                  label={space.name}
                  start={<SpaceIcon space={space} size={SPACE_ICON_SIZE} />}
                  end={
                    invitingToSpace && invitingSpace?.id === space.id ? (
                      <CircularProgress size="sm" />
                    ) : (
                      <PaperPlaneTiltIcon
                        size={ROW_ICON_SIZE}
                        weight="fill"
                        color={theme.typography.colors.primary}
                      />
                    )
                  }
                  disabled={invitingToSpace}
                  onPress={() => inviteToSpace(space)}
                />
              ))}
            </SheetSection>
          )}
        </SheetSections>
      </SheetPage>
    );
  },
);

const styles = StyleSheet.create({
  empty: {
    alignItems: "center",
    paddingVertical: 16,
  },
});
