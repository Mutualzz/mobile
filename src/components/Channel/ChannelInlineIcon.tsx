import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { MessageReactionEmoji } from "@components/Message/MessageReactionEmoji";
import type { Channel } from "@stores/objects/Channel";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import type { IconProps } from "phosphor-react-native";

interface Props extends Pick<IconProps, "color" | "weight"> {
  channel: Channel;
  size?: number;
  voiceActive?: boolean;
}

export const ChannelInlineIcon = observer(
  ({ channel, size = 16, voiceActive, ...props }: Props) => {
    if (channel.iconEmoji)
      return <MessageReactionEmoji emoji={channel.iconEmoji} size={size} />;

    if (channel.spaceId && channel.iconUrl)
      return (
        <Image
          source={{ uri: channel.iconUrl }}
          accessibilityIgnoresInvertColors
          contentFit="cover"
          style={{
            width: size,
            height: size,
            borderRadius: channel.flags.has("RoundedIcon")
              ? size / 2
              : size / 4,
          }}
        />
      );

    return (
      <ChannelIcon
        type={channel.type}
        isForumPost={channel.isForumPost}
        voiceActive={voiceActive}
        size={size}
        {...props}
      />
    );
  },
);
