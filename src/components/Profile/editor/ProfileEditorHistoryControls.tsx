import { IconButton } from "@components/IconButton";
import { useTheme } from "@mutualzz/ui-native";
import { ArrowArcLeftIcon, ArrowArcRightIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

interface Props {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const ProfileEditorHistoryControls = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: Props) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const iconColor = String(theme.typography.colors.primary);

  return (
    <View style={styles.row}>
      <IconButton
        padding={8}
        disabled={!canUndo}
        accessibilityLabel={t("undo")}
        onPress={onUndo}
        style={{ opacity: canUndo ? 1 : 0.4 }}
      >
        <ArrowArcLeftIcon size={20} color={iconColor} />
      </IconButton>
      <IconButton
        padding={8}
        disabled={!canRedo}
        accessibilityLabel={t("redo")}
        onPress={onRedo}
        style={{ opacity: canRedo ? 1 : 0.4 }}
      >
        <ArrowArcRightIcon size={20} color={iconColor} />
      </IconButton>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
});
