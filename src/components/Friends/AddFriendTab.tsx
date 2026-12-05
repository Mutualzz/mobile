import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import {
  HttpException,
  HttpStatusCode,
  RelationshipType,
} from "@mutualzz/types";
import { Divider, InputDefault, Typography } from "@mutualzz/ui-native";
import { Invite } from "@stores/objects/Invite";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import { CopyIcon } from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

export const AddFriendTab = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const [identifier, setIdentifier] = useState("");
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trimmed = identifier.trim();

  const matchingRelationship = app.relationships.all.find(
    (relationship) =>
      relationship.otherUser?.username === trimmed ||
      relationship.otherUserId === trimmed,
  );

  const isBlocked = matchingRelationship?.type === RelationshipType.Blocked;
  const isFriend = matchingRelationship?.type === RelationshipType.Friend;
  const alreadySent =
    matchingRelationship?.type === RelationshipType.OutgoingRequest;

  const buttonLabel = isFriend
    ? t("friends.alreadyFriends")
    : alreadySent
      ? t("friends.alreadySent")
      : t("friends.sendRequest");

  const isDisabled = !trimmed || isBlocked || isFriend || alreadySent;

  const { mutate: sendFriendRequest } = useMutation({
    mutationFn: () => app.relationships.sendFriendRequest(identifier),
    onError: (error: HttpException) => {
      const status = error instanceof HttpException ? error.status : null;
      const message =
        status === HttpStatusCode.NotFound
          ? t("friends.unknownUsername")
          : error instanceof Error
            ? error.message
            : t("friends.unknownUsername");
      app.toasts.error(message);
    },
  });

  const {
    data: friendInvite,
    isLoading: isLoadingFriendInvite,
    refetch: refetchFriendInvite,
  } = useQuery({
    queryKey: ["friend-invite"],
    queryFn: () => app.relationships.getFriendInvite(),
  });

  const { mutate: createFriendInvite, isPending: isCreatingFriendInvite } =
    useMutation({
      mutationFn: () => app.relationships.createFriendInvite(),
      onSuccess: () => refetchFriendInvite(),
    });

  useEffect(() => {
    if (isLoadingFriendInvite || friendInvite || isCreatingFriendInvite) return;
    createFriendInvite();
  }, [
    isLoadingFriendInvite,
    friendInvite,
    isCreatingFriendInvite,
    createFriendInvite,
  ]);

  useEffect(
    () => () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    },
    [],
  );

  const friendInviteUrl = friendInvite
    ? Invite.constructUrl(friendInvite.code)
    : "";

  const copyFriendInvite = async () => {
    if (!friendInviteUrl) return;
    await Clipboard.setStringAsync(friendInviteUrl);
    setCopied(true);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Typography level="body-lg">{t("friends.addTitle")}</Typography>
        <Typography textColor="secondary">
          {t("friends.addDescription")}
        </Typography>
        <InputDefault
          fullWidth
          value={identifier}
          onChangeText={setIdentifier}
          placeholder={t("friends.usernamePlaceholder")}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="send"
          onSubmitEditing={() => {
            if (!isDisabled) sendFriendRequest();
          }}
          endDecorator={
            <View>
              <Button
                size="sm"
                color="primary"
                disabled={isDisabled}
                onPress={() => sendFriendRequest()}
              >
                {buttonLabel}
              </Button>
            </View>
          }
        />
      </View>

      <Divider />

      <View style={styles.section}>
        <Typography level="body-lg">{t("friends.friendLinkTitle")}</Typography>
        <Typography textColor="secondary">
          {t("friends.friendLinkDescription")}
        </Typography>

        {!friendInvite && (isLoadingFriendInvite || isCreatingFriendInvite) && (
          <Typography textColor="secondary">
            {t("friends.creatingLink")}
          </Typography>
        )}

        {friendInvite && (
          <InputDefault
            fullWidth
            readOnly
            value={friendInviteUrl}
            endDecorator={
              <View>
                <Button
                  size="sm"
                  padding={4}
                  variant="soft"
                  color="neutral"
                  startDecorator={<CopyIcon />}
                  disabled={copied}
                  onPress={() => void copyFriendInvite()}
                >
                  {copied ? t("friends.copied") : t("friends.copy")}
                </Button>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 10,
  },
  section: {
    gap: 5,
  },
});
