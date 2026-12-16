import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { CameraRotateIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet } from "react-native";

const BUTTON_SIZE = 32;

export const CameraFlipButton = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");

  if (!app.voice.flipCameraTarget) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("voice.controls.switchCamera")}
      hitSlop={8}
      onPress={() => app.voice.flipCamera()}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: formatColor(theme.colors.background, {
            alpha: pressed ? 92 : 75,
            format: "hexa",
          }),
        },
      ]}
    >
      <CameraRotateIcon
        size={18}
        weight="fill"
        color={theme.typography.colors.primary}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    right: 8,
    bottom: 8,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
  },
});
