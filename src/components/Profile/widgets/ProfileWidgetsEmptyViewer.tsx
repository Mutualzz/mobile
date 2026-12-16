import { Button } from "@components/Button";
import { useProfileScrimStyle } from "@components/Profile/shared/ProfileScrim";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { DeviceMobileIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

interface Props {
  isSelf?: boolean;
  onCustomize?: () => void;
}

export function ProfileWidgetsEmptyViewer({ isSelf, onCustomize }: Props) {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const scrimStyle = useProfileScrimStyle();

  if (isSelf)
    return (
      <View style={styles.container}>
        <View style={[styles.card, scrimStyle]}>
          <Typography level="title-md" style={styles.centered}>
            {t("profile.viewer.emptySelfTitle")}
          </Typography>
          <Typography
            level="body-sm"
            style={[styles.centered, { opacity: 0.75 }]}
          >
            {t("profile.viewer.emptySelfDescription")}
          </Typography>
          {onCustomize ? (
            <View style={styles.buttonRow}>
              <Button
                style={{ alignSelf: "center" }}
                color="primary"
                onPress={onCustomize}
              >
                {t("profile.customizeProfile")}
              </Button>
            </View>
          ) : null}
        </View>
      </View>
    );

  return (
    <View style={styles.container}>
      <DeviceMobileIcon size={28} color={theme.typography.colors.muted} />
      <Typography level="body-sm" textColor="muted" style={styles.centered}>
        {t("profile.viewer.emptyMobile")}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 480,
    alignItems: "center",
    gap: 12,
    padding: 24,
    borderRadius: 12,
  },
  buttonRow: {
    alignItems: "center",
  },
  centered: {
    textAlign: "center",
  },
});
