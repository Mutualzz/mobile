import { Twemoji } from "@components/emojis/Twemoji";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { useAppStore } from "@hooks/useStores";
import type { Role } from "@stores/objects/Role";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";

interface RoleIconImageProps {
  imageUrl?: string | null;
  unicodeEmoji?: string | null;
  size?: number;
  accessibilityLabel?: string;
}

export const RoleIconImage = ({
  imageUrl,
  unicodeEmoji,
  size = 18,
  accessibilityLabel,
}: RoleIconImageProps) => {
  if (imageUrl)
    return (
      <Image
        source={{ uri: imageUrl }}
        style={{ width: size, height: size }}
        contentFit="contain"
        accessibilityLabel={accessibilityLabel}
      />
    );

  if (unicodeEmoji)
    return (
      <Twemoji
        value={unicodeEmoji}
        size={size}
        accessibilityLabel={accessibilityLabel}
      />
    );

  return null;
};

interface Props {
  role: Role | null | undefined;
  size?: number;
  respectSetting?: boolean;
}

export const RoleIcon = observer(
  ({ role, size = 18, respectSetting = true }: Props) => {
    const app = useAppStore();

    if (!role?.hasIcon) return null;
    if (respectSetting && app.settings?.showRoleIcons === false) return null;

    return (
      <RoleIconImage
        imageUrl={role.iconUrl}
        unicodeEmoji={role.unicodeEmoji}
        size={size}
        accessibilityLabel={markdownToPlainText(role.name)}
      />
    );
  },
);
