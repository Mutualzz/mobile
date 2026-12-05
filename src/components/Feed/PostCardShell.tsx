import { usePostActionsSheet } from "@components/Feed/PostActionsPage";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import type { Post } from "@stores/objects/Post";
import { FEED_COLUMN_MAX_WIDTH } from "@utils/feedLayout";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";

const LONG_PRESS_DELAY_MS = 350;

export const PostCardShell = observer(
  ({ post, children }: { post: Post; children: ReactNode }) => {
    const app = useAppStore();
    const openPostActions = usePostActionsSheet();

    return (
      <Pressable
        onLongPress={() => openPostActions(post)}
        delayLongPress={LONG_PRESS_DELAY_MS}
        style={styles.pressable}
      >
        <Paper
          variant="elevation"
          surfaceRole="card"
          elevation={app.settings?.preferEmbossed ? 5 : 1}
          style={styles.card}
        >
          {children}
        </Paper>
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  pressable: {
    width: "100%",
    maxWidth: FEED_COLUMN_MAX_WIDTH,
    alignSelf: "center",
  },
  card: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
    padding: 12,
    gap: 10,
  },
});
