import { baseDarkTheme } from "@mutualzz/ui-core";
import { WarningIcon } from "phosphor-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: baseDarkTheme.colors.background,
  },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  title: {
    color: baseDarkTheme.typography.colors.primary,
    fontSize: baseDarkTheme.typography.levels["title-lg"].fontSize,
    fontWeight: "700",
    textAlign: "center",
  },
  body: {
    color: baseDarkTheme.typography.colors.secondary,
    fontSize: baseDarkTheme.typography.levels["body-md"].fontSize,
    lineHeight: 22,
    textAlign: "center",
    maxWidth: 420,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    backgroundColor: baseDarkTheme.colors.primary,
  },
  buttonText: {
    color: baseDarkTheme.typography.colors.primary,
    fontSize: baseDarkTheme.typography.levels["body-md"].fontSize,
    fontWeight: "700",
  },
});

interface Props {
  onReload: () => void;
}

export function AppCrashFallback({ onReload }: Props) {
  const { t } = useTranslation("common");

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <WarningIcon
          size={48}
          weight="fill"
          color={baseDarkTheme.colors.warning}
        />
        <Text style={styles.title}>{t("crash.title")}</Text>
        <Text style={styles.body}>{t("crash.bodyDesktop")}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={onReload}
          style={styles.button}
        >
          <Text style={styles.buttonText}>{t("reload")}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
