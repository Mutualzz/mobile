import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";
import { StyleSheet } from "react-native";

export const PostHashtags = observer(({ post }: { post: Post }) => {
  const { theme } = useTheme();

  if (post.hashtags.length === 0) return null;

  return (
    <Box style={styles.row}>
      {post.hashtags.map((hashtag) => (
        <Box
          key={hashtag.id}
          style={[
            styles.pill,
            {
              backgroundColor: formatColor(theme.colors.info, {
                alpha: 13,
                format: "hexa",
              }),
            },
          ]}
        >
          <Typography level="body-sm">#{hashtag.tag}</Typography>
        </Box>
      ))}
    </Box>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    paddingHorizontal: 6,
    borderRadius: 4,
  },
});
