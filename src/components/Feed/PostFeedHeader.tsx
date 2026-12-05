import { Time } from "@components/Time/Time";
import { UserAvatar } from "@components/User/UserAvatar";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const PostFeedHeader = observer(({ post }: { post: Post }) => {
  const { t } = useTranslation("chat");

  return (
    <Box
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <Box
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          flex: 1,
          minWidth: 0,
        }}
      >
        <UserAvatar user={post.author} size="md" badge />
        <Box style={{ flex: 1, minWidth: 0 }}>
          <Typography level="body-md" weight={700} truncate="single">
            {post.author?.displayName ?? t("unknownUser")}
          </Typography>
          <Time
            value={post.createdAt}
            defaultMode="calendar"
            toggleOnPress={false}
            typographyProps={{ level: "body-xs", textColor: "muted" }}
          />
        </Box>
      </Box>
    </Box>
  );
});
