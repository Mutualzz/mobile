import { BotCommandsSection } from "@components/Commands/BotCommandsSection";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { MemberBanPage } from "@components/SpaceSettings/MemberBanPage";
import { MemberKickPage } from "@components/SpaceSettings/MemberKickPage";
import { MemberTimeoutPage } from "@components/SpaceSettings/MemberTimeoutPage";
import { InviteToSpacePage } from "@components/User/InviteToSpacePage";
import { MemberNicknamePage } from "@components/User/MemberNicknamePage";
import { MemberMoveVoicePage } from "@components/User/MemberMoveVoicePage";
import { MemberVoiceModerationSection } from "@components/User/MemberVoiceModerationSection";
import { UserRolesPage } from "@components/User/UserRolesPage";
import { UserVoiceControlsSection } from "@components/User/UserVoiceControlsSection";
import { useAddBot } from "@hooks/useAddBot";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useReport } from "@hooks/useReport";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { useUserRelationshipActions } from "@hooks/useUserRelationshipActions";
import { ApplicationCommandType } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import type { AccountStore } from "@stores/Account.store";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { useMutation } from "@tanstack/react-query";
import { buildProfileUrl } from "@utils/appUrl";
import { isBotUser } from "@utils/botUser";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import {
  ArrowsLeftRightIcon,
  BellIcon,
  BellSlashIcon,
  ChatCircleIcon,
  CheckCircleIcon,
  DoorOpenIcon,
  FlagIcon,
  GavelIcon,
  LinkIcon,
  PencilSimpleIcon,
  PhoneXIcon,
  PlusIcon,
  ProhibitIcon,
  TimerIcon,
  ShieldCheckIcon,
  UserMinusIcon,
  UserPlusIcon,
  XCircleIcon,
} from "phosphor-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

export interface UserActionsPageProps {
  user: User | AccountStore;
  space?: Space;
  member?: SpaceMember;
  insideDMs?: boolean;
  groupChannel?: Channel;
  context?: "menu" | "profile";
}

export const UserActionsPage = observer(
  ({
    user,
    space,
    member: initialMember,
    insideDMs = false,
    groupChannel,
    context = "menu",
  }: UserActionsPageProps) => {
    const app = useAppStore();
    const page = useSheetPage();
    const report = useReport();
    const openUserProfile = useOpenUserProfile();
    const { navigate } = useAppNavigation();
    const { t } = useTranslation("chat");
    const { t: tSpace } = useTranslation("space");

    const member = initialMember
      ? (space?.members.peek(initialMember.userId) ?? initialMember)
      : undefined;
    const me = space?.members.me;
    const activeChannel = app.channels.active;
    const openDmChannel = groupChannel ?? activeChannel;
    const isInOpenDm =
      !!openDmChannel &&
      !openDmChannel.spaceId &&
      !!openDmChannel.recipientIds?.includes(user.id);
    const isInOpenSpace =
      !!member && !!space && activeChannel?.spaceId === space.id;
    const commandChannel = isInOpenDm
      ? openDmChannel
      : isInOpenSpace
        ? activeChannel
        : null;
    const meId = app.account?.id;
    const isSelf = meId === user.id;
    const isBot = isBotUser(user);
    const { canAddBot, openAddPage } = useAddBot(user.id, isBot);
    const isViewerStaff = app.account?.isStaff ?? false;
    const inProfile = context === "profile";
    const cannotDm = "viewerCanDm" in user && user.viewerCanDm === false;

    useEffect(() => {
      if (isSelf) return;
      void app.users.resolve(user.id);
    }, [app.users, isSelf, user.id]);

    const dismiss = async () => {
      if (inProfile) {
        page.pop();
        return;
      }
      await page.close();
    };

    const closeSheet = () => {
      void dismiss();
    };

    const {
      isFriend,
      isIncomingRequest,
      isOutgoingRequest,
      iBlockedThem,
      relationshipPending,
      addFriend,
      acceptFriend,
      declineFriend,
      removeFriend,
      blockUser,
      unblockUser,
    } = useUserRelationshipActions(user.id, { onComplete: closeSheet });

    const relationship = app.relationships.getForMe(user.id);
    const theyBlockedMe =
      Boolean(relationship?.isBlocked) && relationship?.userId !== meId;

    const dmChannel =
      insideDMs && meId ? app.channels.getDMChannel(meId, user.id) : null;
    const readState = dmChannel ? app.readStates.get(dmChannel.id) : null;

    const userVoiceChannelId = app.voiceStates.get(user.id)?.channelId;
    const inSameVoiceChannel =
      Boolean(userVoiceChannelId) &&
      userVoiceChannelId === app.voice.currentChannelId;
    const spaceVoiceState =
      space && member ? app.voiceStates.get(member.userId) : undefined;
    const voiceState =
      spaceVoiceState?.spaceId === space?.id && spaceVoiceState?.channelId
        ? spaceVoiceState
        : undefined;

    const canKickMember = member
      ? (me?.canManageMember(member, "KickMembers") ?? false)
      : false;
    const canBanMember = member
      ? (me?.canManageMember(member, "BanMembers") ?? false)
      : false;
    const canTimeOutMember = member
      ? (me?.canTimeOutMember(member) ?? false)
      : false;
    const canManageNickname = member
      ? (me?.canManageMember(member, "ManageNicknames") ?? false)
      : false;
    const canDisconnectMembers = me?.hasPermission("MoveMembers") ?? false;
    const canMoveMember =
      !!space &&
      !!member &&
      !!me &&
      canDisconnectMembers &&
      (space.ownerId === me.userId ||
        me.canManageMember(member, "MoveMembers"));
    const canRemoveFromGroup =
      Boolean(groupChannel?.ownerId) &&
      groupChannel?.ownerId === meId &&
      !isSelf;
    const username = isBot
      ? (member?.user?.displayName ?? user.displayName)
      : (member?.user?.username ?? user.username);

    const { mutate: openDm, isPending: openingDm } = useMutation({
      mutationKey: ["open-dm", user.id],
      mutationFn: () => app.relationships.openDMWith(user.id),
      onSuccess: async (channel) => {
        await page.closeAll();
        app.setDMDrawerOpen(false);
        navigate(`/@me/${channel.id}`);
      },
    });

    const { mutate: closeDm, isPending: closingDm } = useMutation({
      mutationKey: ["close-dm", user.id],
      mutationFn: async () => {
        if (!meId) return false;
        const channel = app.channels.getDMChannel(meId, user.id);
        if (!channel) return false;
        const wasActive = app.channels.activeId === channel.id;
        await app.channels.closeDM(channel.id);
        return wasActive;
      },
      onSuccess: async (wasActive) => {
        await page.closeAll();
        if (wasActive) navigate("/@me", { replace: true });
      },
    });

    const { mutate: removeFromGroup, isPending: removingFromGroup } =
      useMutation({
        mutationKey: ["remove-group-dm-recipient", groupChannel?.id, user.id],
        mutationFn: async () => {
          if (!groupChannel) return null;
          return app.channels.removeGroupDMRecipient(groupChannel.id, user.id);
        },
        onSuccess: closeSheet,
      });

    const { mutate: disconnectMember, isPending: disconnecting } = useMutation({
      mutationKey: ["moderate-member", member?.id, "disconnect"],
      mutationFn: async () => {
        if (!space || !member) return null;
        closeSheet();
        return app.rest.patch(
          `/spaces/${space.id}/members/${member.userId}/voice`,
          { disconnect: true },
        );
      },
    });

    const { mutate: removeTimeout, isPending: removingTimeout } = useMutation({
      mutationKey: ["member-timeout-remove", space?.id, member?.id],
      mutationFn: async () => {
        if (!member) return;
        await member.updateTimeout(null);
      },
      onSuccess: () => {
        app.toasts.success(
          tSpace("moderation.timeoutRemoved", {
            name: member?.user?.displayName ?? member?.user?.username ?? "",
          }),
        );
      },
      onError: (error: Error) => {
        app.toasts.error(error.message);
      },
    });

    const leaveTo = async (path: Parameters<typeof navigate>[0]) => {
      await page.closeAll();
      navigate(path);
    };

    const copyProfileLink = async () => {
      await Clipboard.setStringAsync(buildProfileUrl(user.username));
      await dismiss();
      app.toasts.success(tSpace("invites.copiedToClipboard"));
    };

    const viewProfile = () => openUserProfile(user, member);

    const openRoles = () => {
      if (!space || !member) return;
      page.push(<UserRolesPage space={space} member={member} />, {
        key: `user-roles-${space.id}-${member.userId}`,
        title: t("contextMenu.roles"),
        subtitle: member.displayName,
      });
    };

    const openSpaceProfile = async () => {
      if (!space) return;
      await page.closeAll();
      navigate({
        pathname: "/settings/profile-editor",
        params: { spaceId: space.id },
      });
    };

    const openNickname = () => {
      if (!space || !member) return;
      page.push(<MemberNicknamePage space={space} member={member} />, {
        key: `member-nickname-${space.id}-${member.userId}`,
        title: tSpace("spaceProfile.changeNicknameTitle", {
          name: member.user?.displayName ?? user.displayName,
        }),
      });
    };

    const openInviteToSpace = () => {
      page.push(<InviteToSpacePage user={user} />, {
        key: `user-invite-to-space-${user.id}`,
        title: t("contextMenu.inviteToSpace"),
      });
    };

    const openMoveVoice = () => {
      if (!space || !member || !voiceState?.channelId) return;
      page.push(
        <MemberMoveVoicePage
          space={space}
          member={member}
          currentChannelId={voiceState.channelId}
        />,
        {
          key: `member-move-voice-${space.id}-${member.userId}`,
          title: t("contextMenu.moveToVoice"),
          subtitle: member.displayName,
        },
      );
    };

    const openKick = () => {
      if (!space || !member) return;
      page.push(<MemberKickPage space={space} member={member} />, {
        key: `member-kick-${space.id}-${member.userId}`,
        title: tSpace("moderation.kickFromSpaceTitle", {
          name: username,
        }),
      });
    };

    const openTimeout = () => {
      if (!member) return;
      page.push(<MemberTimeoutPage member={member} />, {
        key: `member-timeout-${member.spaceId}-${member.userId}`,
        title: tSpace("moderation.timeoutTitle", {
          name: member.user?.displayName ?? member.user?.username ?? "",
        }),
      });
    };

    const openBan = () => {
      if (!space || !member) return;
      page.push(<MemberBanPage space={space} member={member} />, {
        key: `member-ban-${space.id}-${member.userId}`,
        title: tSpace("moderation.banTitle", {
          name: member.user?.displayName ?? member.user?.username ?? "",
        }),
      });
    };

    const openReport = () => {
      report.open({
        targetType: "user",
        targetId: user.id,
        contentLabel: t("contextMenu.reportAccount"),
      });
    };

    return (
      <SheetPage>
        <SheetSections>
          {addFriend.error ? (
            <Typography
              level="body-sm"
              color="danger"
              variant="plain"
              accessibilityLiveRegion="polite"
            >
              {addFriend.error.message}
            </Typography>
          ) : null}

          {readState ? (
            <SheetSection>
              <SheetRow
                label={t("contextMenu.markAsRead")}
                icon={CheckCircleIcon}
                disabled={!readState.isUnread}
                onPress={() => {
                  void readState.ack();
                  closeSheet();
                }}
              />
              <SheetRow
                label={
                  readState.isMuted
                    ? t("contextMenu.unmuteNotifications")
                    : t("contextMenu.muteNotifications")
                }
                icon={readState.isMuted ? BellIcon : BellSlashIcon}
                onPress={() => {
                  void readState.setMuted(!readState.isMuted);
                  closeSheet();
                }}
              />
            </SheetSection>
          ) : null}

          {isBot ? (
            canAddBot ? (
              <SheetSection>
                <SheetRow
                  label={tSpace("addBot.add")}
                  icon={PlusIcon}
                  iconWeight="bold"
                  onPress={openAddPage}
                />
              </SheetSection>
            ) : null
          ) : isSelf ? (
            <SheetSection>
              {!inProfile ? (
                <SheetRow
                  label={t("contextMenu.viewProfile")}
                  caret
                  onPress={viewProfile}
                />
              ) : null}
              <SheetRow
                label={t("contextMenu.copyProfileLink")}
                icon={LinkIcon}
                onPress={() => void copyProfileLink()}
              />
              <SheetRow
                label={t("contextMenu.editProfile")}
                icon={PencilSimpleIcon}
                onPress={() => void leaveTo("/settings/profile-editor")}
              />
            </SheetSection>
          ) : (
            <SheetSection>
              {!inProfile ? (
                <SheetRow
                  label={t("contextMenu.viewProfile")}
                  caret
                  onPress={viewProfile}
                />
              ) : null}
              {!insideDMs && !inProfile ? (
                <SheetRow
                  label={t("contextMenu.message")}
                  icon={ChatCircleIcon}
                  disabled={
                    openingDm || iBlockedThem || theyBlockedMe || cannotDm
                  }
                  onPress={() => openDm()}
                />
              ) : null}
              <SheetRow
                label={t("contextMenu.copyProfileLink")}
                icon={LinkIcon}
                onPress={() => void copyProfileLink()}
              />
              <SheetRow
                label={t("contextMenu.inviteToSpace")}
                caret
                disabled={iBlockedThem || theyBlockedMe || cannotDm}
                onPress={openInviteToSpace}
              />
              {insideDMs ? (
                <SheetRow
                  label={t("contextMenu.closeDm")}
                  icon={XCircleIcon}
                  disabled={closingDm}
                  onPress={() => closeDm()}
                />
              ) : null}
            </SheetSection>
          )}

          {!isSelf && !isBot ? (
            <SheetSection>
              {!isFriend && !isIncomingRequest && !isOutgoingRequest ? (
                <SheetRow
                  label={t("contextMenu.addFriend")}
                  icon={UserPlusIcon}
                  disabled={relationshipPending || iBlockedThem}
                  onPress={() => addFriend.mutate()}
                />
              ) : null}
              {isIncomingRequest ? (
                <SheetRow
                  label={t("contextMenu.acceptFriendRequest")}
                  icon={UserPlusIcon}
                  disabled={relationshipPending || iBlockedThem}
                  onPress={() => acceptFriend.mutate()}
                />
              ) : null}
              {isIncomingRequest ? (
                <SheetRow
                  label={t("contextMenu.declineFriendRequest")}
                  icon={XCircleIcon}
                  disabled={relationshipPending || iBlockedThem}
                  onPress={() => declineFriend.mutate()}
                />
              ) : null}
              {isOutgoingRequest ? (
                <SheetRow
                  label={t("contextMenu.cancelFriendRequest")}
                  icon={XCircleIcon}
                  disabled={relationshipPending || iBlockedThem}
                  onPress={() => declineFriend.mutate()}
                />
              ) : null}
              {isFriend ? (
                <SheetRow
                  label={t("contextMenu.removeFriend")}
                  icon={UserMinusIcon}
                  disabled={relationshipPending || iBlockedThem}
                  onPress={() => removeFriend.mutate()}
                />
              ) : null}
            </SheetSection>
          ) : null}

          {space && member ? (
            <SheetSection>
              <SheetRow
                label={t("contextMenu.roles")}
                caret
                onPress={openRoles}
              />
              {isSelf ? (
                <SheetRow
                  label={tSpace("spaceProfile.menuEdit")}
                  caret
                  onPress={() => void openSpaceProfile()}
                />
              ) : null}
              {!isSelf && canManageNickname ? (
                <SheetRow
                  label={tSpace("spaceProfile.changeNickname")}
                  caret
                  onPress={openNickname}
                />
              ) : null}
            </SheetSection>
          ) : null}

          {commandChannel ? (
            <BotCommandsSection
              channel={commandChannel}
              type={ApplicationCommandType.User}
              targetId={user.id}
            />
          ) : null}

          {!isSelf && inSameVoiceChannel ? (
            <UserVoiceControlsSection userId={user.id} />
          ) : null}

          {space && member && voiceState ? (
            <MemberVoiceModerationSection
              space={space}
              member={member}
              voiceState={voiceState}
            />
          ) : null}

          {isViewerStaff && !isSelf ? (
            <SheetSection>
              <SheetRow
                label={t("contextMenu.openInStaffPanel")}
                icon={ShieldCheckIcon}
                onPress={() => void leaveTo(`/staff/users/${user.id}`)}
              />
            </SheetSection>
          ) : null}

          <SheetSection>
            {canMoveMember && voiceState ? (
              <SheetRow
                label={t("contextMenu.moveToVoice")}
                icon={ArrowsLeftRightIcon}
                caret
                onPress={openMoveVoice}
              />
            ) : null}
            {canDisconnectMembers && voiceState ? (
              <SheetRow
                label={t("voice.connection.disconnect")}
                icon={PhoneXIcon}
                danger
                disabled={disconnecting}
                onPress={() => disconnectMember()}
              />
            ) : null}
            {canTimeOutMember && member ? (
              member.isTimedOut ? (
                <SheetRow
                  label={t("contextMenu.removeTimeout")}
                  icon={TimerIcon}
                  danger
                  disabled={removingTimeout}
                  onPress={() => removeTimeout()}
                />
              ) : (
                <SheetRow
                  label={t("contextMenu.timeoutMember", { username })}
                  icon={TimerIcon}
                  danger
                  onPress={openTimeout}
                />
              )
            ) : null}
            {canKickMember && !isSelf ? (
              <SheetRow
                label={t("contextMenu.kickMember", { username })}
                icon={DoorOpenIcon}
                danger
                onPress={openKick}
              />
            ) : null}
            {canBanMember && !isSelf ? (
              <SheetRow
                label={t("contextMenu.banMember", { username })}
                icon={GavelIcon}
                danger
                onPress={openBan}
              />
            ) : null}
            {canRemoveFromGroup ? (
              <SheetRow
                label={t("contextMenu.removeFromGroup")}
                icon={UserMinusIcon}
                danger
                disabled={removingFromGroup}
                onPress={() => removeFromGroup()}
              />
            ) : null}
            {!isSelf ? (
              <SheetRow
                label={
                  iBlockedThem
                    ? t("contextMenu.unblock")
                    : t("contextMenu.block")
                }
                icon={ProhibitIcon}
                disabled={relationshipPending}
                onPress={() =>
                  iBlockedThem ? unblockUser.mutate() : blockUser.mutate()
                }
              />
            ) : null}
            {!isSelf ? (
              <SheetRow
                label={t("contextMenu.reportUser")}
                icon={FlagIcon}
                danger
                onPress={openReport}
              />
            ) : null}
          </SheetSection>
        </SheetSections>
      </SheetPage>
    );
  },
);
