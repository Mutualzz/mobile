import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { ChannelType } from "@mutualzz/types";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { useMutation } from "@tanstack/react-query";
import { flattenChannels } from "@utils/channelReorder";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  space: Space;
  member: SpaceMember;
  currentChannelId: string;
}

export const MemberMoveVoicePage = observer(
  ({ space, member, currentChannelId }: Props) => {
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const page = useSheetPage();
    const voiceChannels = flattenChannels(space.channels).filter(
      (channel) => channel.type === ChannelType.Voice,
    );

    const { mutate: moveMember, isPending: moving } = useMutation({
      mutationKey: ["move-member-voice", space.id, member.userId],
      mutationFn: (channelId: string) =>
        app.rest.patch(`/spaces/${space.id}/members/${member.userId}/voice`, {
          channelId,
        }),
      onSuccess: () => void page.closeAll(),
      onError: (error) =>
        app.toasts.error(formatRestError(error, tCommon("errors.unknown"))),
    });

    return (
      <SheetPage>
        <SheetSections>
          <SheetSection>
            {voiceChannels.map((channel) => (
              <SheetRow
                key={channel.id}
                label={markdownToPlainText(channel.name)}
                labelNode={
                  <ChannelName
                    name={channel.name}
                    spaceId={channel.spaceId}
                    level="body-md"
                    textStyle={
                      channel.id === currentChannelId
                        ? { fontWeight: "600" }
                        : undefined
                    }
                  />
                }
                start={<ChannelEntityIcon channel={channel} />}
                selectionRole="radio"
                checked={channel.id === currentChannelId}
                disabled={moving}
                onPress={() => {
                  if (channel.id === currentChannelId) return;
                  moveMember(channel.id);
                }}
              />
            ))}
          </SheetSection>
        </SheetSections>
      </SheetPage>
    );
  },
);
