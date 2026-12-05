import { Button } from "@components/Button";
import { ChangelogDetail } from "@components/Changelog/ChangelogDetail";
import { useChangelog } from "@components/Changelog/useChangelog";
import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { SettingsScreen } from "@components/UserSettings/SettingsScreen";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-native";
import { buildChangelogUrl } from "@utils/appUrl";
import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams } from "expo-router";
import { observer } from "mobx-react-lite";
import { LinkIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";

const WhatsNewDetail = () => {
  const { t } = useTranslation(["settings", "common", "chat", "space"]);
  const app = useAppStore();
  const { changelogId } = useLocalSearchParams<{ changelogId: string }>();
  const {
    data: changelog,
    isLoading,
    isError,
  } = useChangelog(changelogId ?? null);

  const copyLink = async () => {
    if (!changelogId) return;
    await Clipboard.setStringAsync(buildChangelogUrl(changelogId));
    app.toasts.success(t("space:invites.copiedToClipboard"));
  };

  return (
    <SettingsScreen
      title={t("common:whatsNew.title")}
      contentStyle={styles.content}
      headerRight={
        changelog ? (
          <Button
            size="sm"
            variant="soft"
            color="neutral"
            startDecorator={<LinkIcon />}
            onPress={() => void copyLink()}
          >
            {t("chat:contextMenu.copyLink")}
          </Button>
        ) : null
      }
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        {changelog ? (
          <Paper
            color="neutral"
            elevation={app.settings?.preferEmbossed ? 2 : 1}
            style={styles.card}
          >
            <ChangelogDetail changelog={changelog} />
          </Paper>
        ) : isLoading ? (
          <ListSkeleton label={t("whatsNew.loading")} count={1} lines={4} />
        ) : isError ? (
          <Typography level="body-sm" textColor="muted" style={styles.empty}>
            {t("common:errors.unknown")}
          </Typography>
        ) : null}
      </ScrollView>
    </SettingsScreen>
  );
};

export default observer(WhatsNewDetail);

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  scroll: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    padding: 0,
    borderRadius: 20,
    overflow: "hidden",
  },
  empty: {
    textAlign: "center",
    paddingVertical: 24,
  },
});
