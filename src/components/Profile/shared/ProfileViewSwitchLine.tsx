import { SpaceIcon } from "@components/Space/SpaceIcon";
import { Typography } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import type { ProfileView } from "./useSpaceProfileView";

interface Props {
  space: Space;
  value: ProfileView;
  onChange: (view: ProfileView) => void;
}

export const ProfileViewSwitchLine = observer(
  ({ space, value, onChange }: Props) => {
    const { t } = useTranslation("settings");
    const isSpaceView = value === "space";

    return (
      <View style={styles.row}>
        {isSpaceView && <SpaceIcon space={space} size={14} />}
        <Typography level="body-xs" textColor="muted">
          {isSpaceView
            ? t("profile.spaceProfile.title")
            : t("profile.spaceProfile.mainProfile")}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          ·
        </Typography>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => onChange(isSpaceView ? "main" : "space")}
        >
          <Typography level="body-xs" textColor="accent">
            {isSpaceView
              ? t("profile.spaceProfile.showMain")
              : t("profile.spaceProfile.showSpace")}
          </Typography>
        </Pressable>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
    marginTop: 2,
  },
});
