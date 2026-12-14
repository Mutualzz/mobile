import { ChannelType } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-native";
import {
  ChatsCircleIcon,
  ChatsTeardropIcon,
  HashIcon,
  LockKeyIcon,
  SpeakerSimpleHighIcon,
  WaveformIcon,
  type IconProps,
} from "phosphor-react-native";

interface Props extends Omit<IconProps, "type"> {
  type: ChannelType;
  voiceActive?: boolean;
}

export const ChannelIcon = ({ type, voiceActive, ...props }: Props) => {
  const { theme } = useTheme();
  const color = theme.typography.colors.secondary;

  switch (type) {
    case ChannelType.Text:
      return <HashIcon color={color} size={16} {...props} />;
    case ChannelType.Voice:
      return voiceActive ? (
        <WaveformIcon color={color} size={16} {...props} />
      ) : (
        <SpeakerSimpleHighIcon
          color={color}
          size={16}
          weight="fill"
          {...props}
        />
      );
    case ChannelType.Forum:
      return (
        <ChatsTeardropIcon color={color} size={16} weight="fill" {...props} />
      );
    case ChannelType.PublicThread:
      return (
        <ChatsCircleIcon color={color} size={16} weight="fill" {...props} />
      );
    case ChannelType.PrivateThread:
      return <LockKeyIcon color={color} size={16} weight="fill" {...props} />;
    default:
      return null;
  }
};
