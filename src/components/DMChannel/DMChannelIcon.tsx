import { DMGroupAvatar } from "@components/DMChannel/DMGroupAvatar";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { Image } from "react-native";

interface Props {
  channel: Channel;
  size: number;
  groupSize?: number;
  presence?: boolean;
}

export const GroupDMIcon = observer(
  ({ channel, size }: { channel: Channel; size: number }) => {
    if (channel.iconUrl) {
      return (
        <Image
          source={{ uri: channel.iconUrl }}
          style={{
            width: size,
            height: size,
            borderRadius: channel.flags.has("RoundedIcon")
              ? size / 2
              : size / 4,
          }}
        />
      );
    }
    return <DMGroupAvatar users={channel.dmRecipientsList} size={size} />;
  },
);

export const DMChannelIcon = observer(
  ({ channel, size, groupSize, presence = false }: Props) => {
    const app = useAppStore();

    if (channel.type !== ChannelType.DM) {
      return <GroupDMIcon channel={channel} size={groupSize ?? size} />;
    }

    const recipient = channel.dmRecipient ?? null;

    return (
      <UserAvatar
        user={recipient}
        size={size}
        badge={presence}
        showInvisible={presence}
        typing={
          presence && recipient
            ? app.typing.isUserTyping(channel.id, recipient.id)
            : false
        }
      />
    );
  },
);
