import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import type { IconProps } from "phosphor-react-native";
import type { ComponentType } from "react";
import { StyleSheet, View } from "react-native";

const TILE_SIZE = 30;
const TILE_ICON_SIZE = 17;
const TILE_FILL_ALPHA = 8;

export const SettingsIconTile = ({
  Icon,
  danger = false,
  rotation,
}: {
  Icon: ComponentType<IconProps>;
  danger?: boolean;
  rotation?: number;
}) => {
  const { theme } = useTheme();
  const tint = danger ? theme.colors.danger : theme.typography.colors.primary;

  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: formatColor(tint, {
            alpha: TILE_FILL_ALPHA,
            format: "hexa",
          }),
        },
      ]}
    >
      <View
        style={rotation ? { transform: [{ rotate: `${rotation}deg` }] } : null}
      >
        <Icon
          size={TILE_ICON_SIZE}
          weight="fill"
          color={
            danger ? theme.colors.danger : theme.typography.colors.secondary
          }
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
});
