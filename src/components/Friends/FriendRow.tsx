import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { SmallActivityStatus } from "@components/SmallActivityStatus";
import { UserAvatar } from "@components/User/UserAvatar";
import { useUserRowStyle } from "@components/userRowStyle";
import { useOpenChannel } from "@hooks/useOpenChannel";
import { useAppStore } from "@hooks/useStores";
import { useUserActions } from "@hooks/useUserActions";
import { formatRestError } from "@mutualzz/client";
import { Box } from "@mutualzz/ui-native";
import type { Relationship } from "@stores/objects/Relationship";
import { observer } from "mobx-react-lite";
import { ChatCircleIcon, CheckIcon, XIcon } from "phosphor-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
} from "react-native";
import { UserDisplayName } from "@components/User/UserDisplayName";

const RowAction = ({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
}) => (
  <IconButton
    color="neutral"
    variant="solid"
    padding={8}
    accessibilityLabel={label}
    onPress={(event: GestureResponderEvent) => {
      event.stopPropagation();
      onPress();
    }}
  >
    {icon}
  </IconButton>
);

export const FriendRow = observer(
  ({ relationship }: { relationship: Relationship }) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const { t: tCommon } = useTranslation("common");
    const rowStyle = useUserRowStyle();
    const openChannel = useOpenChannel();
    const { open: openUserActions } = useUserActions();
    const user = relationship.otherUser;
    if (!user) return null;

    const presence = app.presence.get(user.id);

    const openDM = async () => {
      try {
        openChannel(await app.channels.openDM(user.id));
      } catch (error) {
        app.toasts.error(formatRestError(error, t("dm.createFailed")));
      }
    };

    const runAction = (action: () => Promise<unknown>) => {
      action().catch((error: unknown) =>
        app.toasts.error(formatRestError(error, tCommon("errors.unknown"))),
      );
    };

    return (
      <Pressable
        onPress={() => void openDM()}
        onLongPress={() => openUserActions({ user })}
        accessibilityRole="button"
        accessibilityLabel={user.displayName}
      >
        <Paper
          elevation={app.settings?.preferEmbossed ? 3 : 0}
          style={[rowStyle, styles.row]}
        >
          <UserAvatar user={user} size="md" badge />
          <Box style={styles.text}>
            <UserDisplayName
              userId={user.id}
              nameStyle={user.displayNameStyle}
              level="body-md"
              truncate="single"
            >
              {user.displayName}
            </UserDisplayName>
            {presence && (
              <SmallActivityStatus userId={user.id} presence={presence} />
            )}
          </Box>
          <Box style={styles.actions}>
            {relationship.isFriend && (
              <RowAction
                label={t("contextMenu.message")}
                icon={<ChatCircleIcon weight="fill" />}
                onPress={() => void openDM()}
              />
            )}
            {relationship.isOutgoingRequest && (
              <RowAction
                label={t("contextMenu.cancelFriendRequest")}
                icon={<XIcon />}
                onPress={() =>
                  runAction(() =>
                    app.relationships.cancelFriendRequest(user.id),
                  )
                }
              />
            )}
            {relationship.isIncomingRequest && (
              <>
                <RowAction
                  label={t("contextMenu.acceptFriendRequest")}
                  icon={<CheckIcon />}
                  onPress={() =>
                    runAction(() =>
                      app.relationships.acceptFriendRequest(user.id),
                    )
                  }
                />
                <RowAction
                  label={t("contextMenu.declineFriendRequest")}
                  icon={<XIcon />}
                  onPress={() =>
                    runAction(() =>
                      app.relationships.declineFriendRequest(user.id),
                    )
                  }
                />
              </>
            )}
          </Box>
        </Paper>
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    borderRadius: 6,
    borderLeftWidth: 0,
    borderRightWidth: 0,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 0,
  },
});
