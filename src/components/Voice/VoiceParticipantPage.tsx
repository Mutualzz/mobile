import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { MemberVoiceModerationSection } from "@components/User/MemberVoiceModerationSection";
import { UserStreamControlsSection } from "@components/User/UserStreamControlsSection";
import { UserVoiceControlsSection } from "@components/User/UserVoiceControlsSection";
import { useOpenUserProfile } from "@hooks/useOpenUserProfile";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Space } from "@stores/objects/Space";
import type { VoiceState } from "@stores/objects/VoiceState";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { PhoneXIcon } from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

const ENTITY_AVATAR_SIZE = 32;

interface VoiceParticipantPageProps {
  space: Space;
  state: VoiceState;
}

export const VoiceParticipantPage = observer(
  ({ space, state: initialState }: VoiceParticipantPageProps) => {
    const app = useAppStore();
    const page = useSheetPage();
    const openUserProfile = useOpenUserProfile();
    const { t } = useTranslation("chat");
    const state = app.voiceStates.get(initialState.userId) ?? initialState;
    const member = space.members.get(state.userId);
    const user = member?.user ?? state.user;
    const isSelf = state.userId === app.account?.id;
    const connected =
      !!state.channelId &&
      app.voice.isJoinedToChannel(state.channelId) &&
      app.voice.connectionStatus === "connected";
    const canDisconnect =
      space.members.me?.hasPermission("MoveMembers") ?? false;

    const { mutate: disconnectMember, isPending: disconnecting } = useMutation({
      mutationKey: ["voice-disconnect", space.id, state.userId],
      mutationFn: () =>
        app.rest.patch(`/spaces/${space.id}/members/${state.userId}/voice`, {
          disconnect: true,
        }),
      onSuccess: () => page.pop(),
    });

    return (
      <SheetPage>
        <SheetSections>
          {!isSelf && connected ? (
            <UserVoiceControlsSection userId={state.userId} />
          ) : null}
          {!isSelf && connected ? (
            <UserStreamControlsSection userId={state.userId} />
          ) : null}
          {member ? (
            <MemberVoiceModerationSection
              space={space}
              member={member}
              voiceState={state}
            />
          ) : null}
          {canDisconnect && member ? (
            <SheetSection>
              <SheetRow
                label={t("voice.connection.disconnect")}
                icon={PhoneXIcon}
                danger
                disabled={disconnecting}
                onPress={() => disconnectMember()}
              />
            </SheetSection>
          ) : null}
          {user ? (
            <SheetSection>
              <SheetRow
                label={t("contextMenu.viewProfile")}
                caret
                onPress={() => openUserProfile(user, member ?? undefined)}
              />
            </SheetSection>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);

export function useVoiceParticipantPage() {
  const { stack } = useSheetPage();
  const app = useAppStore();
  const { t } = useTranslation("chat");

  return useCallback(
    (space: Space, state: VoiceState) => {
      const member = space.members.get(state.userId);
      const user = member?.user ?? state.user ?? app.users.get(state.userId);
      stack(<VoiceParticipantPage space={space} state={state} />, {
        key: `voice-participant-${state.userId}`,
        header: "entity",
        entity: {
          avatar: (
            <UserAvatar user={user ?? undefined} size={ENTITY_AVATAR_SIZE} />
          ),
          name: member?.displayName ?? user?.displayName ?? t("deletedUser"),
          detail: user ? `@${user.username}` : undefined,
        },
      });
    },
    [app.users, stack, t],
  );
}
