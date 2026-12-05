import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { MOBILE_UPDATE_URL } from "@utils/appVersion";
import { observer } from "mobx-react-lite";
import { DownloadIcon } from "phosphor-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const UpdateRequiredScreen = observer(() => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const { theme } = useTheme();
  const [checking, setChecking] = useState(false);

  const openUpdate = () => {
    void Linking.openURL(MOBILE_UPDATE_URL).catch(() => {
      return;
    });
  };

  const retry = async () => {
    setChecking(true);
    try {
      await app.checkClientVersion();
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <Box style={styles.content}>
        <DownloadIcon
          size={48}
          weight="fill"
          color={theme.typography.colors.primary}
        />
        <Typography level="title-lg" style={styles.centered}>
          {t("updateRequired.title")}
        </Typography>
        <Typography
          level="body-md"
          textColor="secondary"
          style={[styles.centered, styles.body]}
        >
          {t("updateRequired.body")}
        </Typography>
        <Box style={styles.actions}>
          <Button
            color="primary"
            variant="solid"
            fullWidth
            onPress={openUpdate}
          >
            {t("updater.installUpdate")}
          </Button>
          <Button
            variant="soft"
            fullWidth
            loading={checking}
            disabled={checking}
            onPress={() => void retry()}
          >
            {t("retry")}
          </Button>
        </Box>
      </Box>
    </SafeAreaView>
  );
});

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
  },
  centered: {
    textAlign: "center",
  },
  body: {
    maxWidth: 420,
  },
  actions: {
    width: "100%",
    maxWidth: 360,
    gap: 8,
  },
});
