import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { FolderIcon } from "phosphor-react-native";
import { StyleSheet, View } from "react-native";

const ENTITY_ICON_SIZE = 32;
const TINT_ALPHA = 18;

export const ChannelEntityIcon = observer(
  ({ channel }: { channel: Channel }) => {
    const { theme } = useTheme();
    const iconColor = theme.typography.colors.secondary;

    if (channel.iconUrl) {
      return (
        <Image
          source={{ uri: channel.iconUrl }}
          style={styles.icon}
          contentFit="cover"
        />
      );
    }

    return (
      <View
        style={[
          styles.icon,
          {
            backgroundColor: formatColor(theme.colors.primary, {
              alpha: TINT_ALPHA,
              format: "hexa",
            }),
          },
        ]}
      >
        {channel.isCategory ? (
          <FolderIcon size={18} weight="fill" color={iconColor} />
        ) : (
          <ChannelIcon
            type={channel.type}
            isForumPost={channel.isForumPost}
            size={18}
            color={iconColor}
          />
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  icon: {
    width: ENTITY_ICON_SIZE,
    height: ENTITY_ICON_SIZE,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
