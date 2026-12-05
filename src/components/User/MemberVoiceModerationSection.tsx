import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useAppStore } from "@hooks/useStores";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { VoiceState } from "@stores/objects/VoiceState";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface MemberVoiceModerationSectionProps {
  space: Space;
  member: SpaceMember;
  voiceState: VoiceState;
}

export const MemberVoiceModerationSection = observer(
  ({ space, member, voiceState }: MemberVoiceModerationSectionProps) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const me = space.members.me;
    const canMuteMembers = me?.hasPermission("MuteMembers") ?? false;
    const canDeafenMembers = me?.hasPermission("DeafenMembers") ?? false;

    const { mutate: moderateMember, isPending: moderating } = useMutation({
      mutationKey: ["moderate-member", member.id],
      mutationFn: (action: "mute" | "deafen") =>
        app.rest.patch(
          `/spaces/${space.id}/members/${member.userId}/voice`,
          action === "mute"
            ? { spaceMute: !voiceState.spaceMute }
            : { spaceDeaf: !voiceState.spaceDeaf },
        ),
    });

    return (
      <SheetSection>
        {canMuteMembers ? (
          <SheetRow
            label={t("voice.moderation.spaceMuteToggle")}
            danger
            switchValue={voiceState.spaceMute}
            disabled={moderating}
            onPress={() => moderateMember("mute")}
          />
        ) : null}
        {canDeafenMembers ? (
          <SheetRow
            label={t("voice.moderation.spaceDeafenToggle")}
            danger
            switchValue={voiceState.spaceDeaf}
            disabled={moderating}
            onPress={() => moderateMember("deafen")}
          />
        ) : null}
      </SheetSection>
    );
  },
);
