import { PostDraft, useCreatePostSheet } from "@components/Feed/CreatePostPage";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { useQueryClient } from "@tanstack/react-query";
import { FEED_COLUMN_MAX_WIDTH } from "@utils/feedLayout";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

export const FeedComposerCard = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { navigate } = useAppNavigation();
  const queryClient = useQueryClient();
  const openCreatePost = useCreatePostSheet();
  const [postDraft] = useState(() => new PostDraft());
  const draftText = postDraft.content.trim();

  const openComposer = () =>
    openCreatePost(postDraft, {
      onViewScheduled: () =>
        navigate({ pathname: "/inbox", params: { tab: "scheduled" } }),
      onPosted: () => {
        void queryClient.invalidateQueries({ queryKey: ["posts", "for-you"] });
        void queryClient.invalidateQueries({ queryKey: ["posts", "friends"] });
      },
    });

  return (
    <View style={styles.wrapper}>
      <Paper
        variant="elevation"
        surfaceRole="card"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        style={styles.card}
      >
        <UserAvatar user={app.account} size="md" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("feed.header.createPost")}
          onPress={openComposer}
          style={[
            styles.field,
            {
              backgroundColor: formatColor(theme.typography.colors.muted, {
                alpha: 12,
                format: "hexa",
              }),
            },
          ]}
        >
          <Typography
            level="body-sm"
            textColor={draftText ? "primary" : "muted"}
            truncate="single"
          >
            {draftText || t("feed.composer.placeholder")}
          </Typography>
        </Pressable>
      </Paper>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
  },
  card: {
    width: "100%",
    maxWidth: FEED_COLUMN_MAX_WIDTH,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
  },
  field: {
    flex: 1,
    minWidth: 0,
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 999,
  },
});
