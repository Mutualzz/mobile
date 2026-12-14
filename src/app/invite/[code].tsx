import { Paper } from "@components/Paper";
import { InviteCardSkeleton } from "@components/Skeletons";
import { Button } from "@components/Button";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceInviteBackdrop } from "@components/Space/SpaceInviteBackdrop";
import { Space } from "@stores/objects/Space";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIInvite } from "@mutualzz/types";
import { InviteType } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

const InviteScreen = () => {
  const { t } = useTranslation("auth");
  const app = useAppStore();
  const { navigate } = useAppNavigation();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: invite,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["invite", code],
    queryFn: () => app.rest.get<APIInvite>(`/invites/${code}`),
    retry: 1,
    enabled: !!code,
  });

  const isFriendInvite =
    invite != null && Number(invite.type) === InviteType.Friend;
  const inviteUser = invite?.user ?? invite?.inviter;
  const inviteUserId = invite?.userId ?? invite?.inviterId;
  const relationship = inviteUserId
    ? app.relationships.getForMe(inviteUserId)
    : undefined;
  const isSelf = inviteUserId === app.account?.id;

  useEffect(() => {
    if (!code) return;

    if (app.token) {
      if (app.joiningInviteCode) app.setJoining(null, null);
      return;
    }

    if (!invite) return;

    if (isFriendInvite) {
      app.setJoining(code, null);
      return;
    }

    app.setJoining(code, invite.space);
  }, [app, app.token, code, invite, isFriendInvite]);

  const isInSpace =
    !!invite?.space?.members &&
    !!app.account?.id &&
    invite.space.members.some((m) => m.userId === app.account?.id);

  const goToSpace = () => {
    if (app.needsOnboarding && invite?.spaceId) {
      app.setOnboardingSpace(invite.spaceId);
      app.setJoining(null, null);
      navigate("/onboarding", { replace: true });
      return;
    }

    if (!invite?.spaceId || !invite.channelId) return;
    app.setJoining(null, null);
    app.spaces.setActive(invite.spaceId);
    app.channels.setActive(invite.channelId);
    app.setSpacesDrawerOpen(false);
    navigate(`/spaces/channel/${invite.channelId}`, { replace: true });
  };

  const { mutate: acceptInvite, isPending: isJoining } = useMutation({
    mutationKey: ["accept-invite", code],
    mutationFn: () =>
      app.rest.put(`/spaces/${invite?.spaceId}/members`, {
        channelId: invite?.channelId,
        code: invite?.code,
      }),
    onMutate: () => setActionError(null),
    onSuccess: goToSpace,
    onError: (joinError) => {
      const message = formatRestError(joinError, t("invite.invalidTitle"));
      if (app.needsOnboarding) {
        app.toasts.error(message);
        app.setJoining(null, null);
        navigate("/", { replace: true });
        return;
      }
      setActionError(message);
    },
  });

  const isNsfwBlocked =
    !!invite?.space?.nsfw && !app.settings?.nsfwEnabled && !isInSpace;

  const autoJoinStartedRef = useRef(false);
  const joinsAutomatically =
    !!app.token &&
    app.needsOnboarding &&
    !!invite &&
    !isFriendInvite &&
    !isNsfwBlocked;

  useEffect(() => {
    if (!joinsAutomatically || autoJoinStartedRef.current) return;
    autoJoinStartedRef.current = true;
    if (isInSpace) goToSpace();
    else acceptInvite();
  });

  const { mutate: acceptFriendInvite, isPending: isAddingFriend } = useMutation(
    {
      mutationKey: ["accept-friend-invite", code],
      mutationFn: () => app.relationships.acceptFriendInvite(code),
      onMutate: () => setActionError(null),
      onSuccess: () => {
        app.setJoining(null, null);
        navigate("/");
      },
      onError: (friendError) => {
        setActionError(formatRestError(friendError, t("invite.invalidTitle")));
      },
    },
  );

  const friendActionLabel = relationship?.isFriend
    ? t("invite.friends")
    : relationship?.isOutgoingRequest
      ? t("invite.pending")
      : t("invite.addFriend");

  if (!code) return <Redirect href="/" />;

  if (!app.token && !isLoading && invite) return <Redirect href="/login" />;

  if (!invite && error) {
    return (
      <Box
        style={{
          flex: 1,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Paper style={{ padding: 24, borderRadius: 12, gap: 12 }}>
          <Typography level="body-lg" weight="bold">
            {t("invite.invalidTitle")}
          </Typography>
          <Typography textColor="muted">
            {t("invite.invalidDescription")}
          </Typography>
          <Button onPress={() => navigate("/")}>{t("actions.continue")}</Button>
        </Paper>
      </Box>
    );
  }

  return (
    <SpaceInviteBackdrop
      backgroundUrl={
        invite?.space && !isFriendInvite
          ? Space.constructInviteBackgroundUrl(
              invite.space.id,
              invite.space.inviteBackground,
            )
          : null
      }
    >
      <Box
        style={{
          flex: 1,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Paper
          style={{
            padding: 24,
            borderRadius: 12,
            gap: 16,
            alignItems: "center",
          }}
        >
          {isLoading && <InviteCardSkeleton label={t("invite.loading")} />}

          {!isLoading && invite && isFriendInvite && (
            <>
              {inviteUser && <UserAvatar user={inviteUser} size={64} />}
              <Typography style={{ textAlign: "center" }}>
                {inviteUser?.globalName ??
                  inviteUser?.username ??
                  t("invite.friendInvite")}
              </Typography>
              <Typography textColor="muted" style={{ textAlign: "center" }}>
                {t("invite.wantsToBeFriend")}
              </Typography>
              <Button
                fullWidth
                disabled={
                  isAddingFriend ||
                  isSelf ||
                  relationship?.isFriend ||
                  relationship?.isOutgoingRequest
                }
                onPress={() => acceptFriendInvite()}
              >
                {isSelf ? t("invite.thisIsYourInviteLink") : friendActionLabel}
              </Button>
            </>
          )}

          {!isLoading && invite?.space && !isFriendInvite && (
            <>
              <SpaceIcon space={invite.space} size={64} />
              <Typography style={{ textAlign: "center" }}>
                {invite.inviter
                  ? t("invite.invitedYouToJoin", {
                      name:
                        invite.inviter.globalName ?? invite.inviter.username,
                    })
                  : t("invite.spaceInvite")}
              </Typography>
              <Box
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <Typography
                  level="title-md"
                  weight="bold"
                  style={{ flexShrink: 1 }}
                >
                  {invite.space.name}
                </Typography>
                <SpaceBadge flags={invite.space.flags} size={20} />
              </Box>
              {isNsfwBlocked ? (
                <Typography level="body-sm" style={{ textAlign: "center" }}>
                  {t("invite.nsfwBlocked")}
                </Typography>
              ) : null}
              <Button
                fullWidth
                disabled={isJoining || isNsfwBlocked}
                onPress={() => (isInSpace ? goToSpace() : acceptInvite())}
              >
                {isInSpace ? t("invite.goToSpace") : t("invite.acceptInvite")}
              </Button>
            </>
          )}

          {!isLoading && invite && actionError && (
            <Typography
              variant="plain"
              color="danger"
              level="body-sm"
              accessibilityLiveRegion="polite"
              style={{ textAlign: "center" }}
            >
              {actionError}
            </Typography>
          )}
        </Paper>
      </Box>
    </SpaceInviteBackdrop>
  );
};

export default observer(InviteScreen);
