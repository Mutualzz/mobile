import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { SPACE_GUIDE_WELCOME_MENTION } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { CrownSimpleIcon } from "phosphor-react-native";
import { Fragment, type ReactNode } from "react";

interface Props {
  space: Space;
  authorId: string | null;
  message: string;
  compact?: boolean;
  trailing?: ReactNode;
}

export const GuideWelcomeCard = observer(
  ({ space, authorId, message, compact = false, trailing }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const author = authorId ? space.members.get(authorId) : null;
    const viewerName =
      space.members.me?.displayName ?? app.account?.displayName ?? "";
    const parts = message.split(SPACE_GUIDE_WELCOME_MENTION);
    const textLevel = compact ? "body-xs" : "body-md";

    return (
      <Paper
        variant="outlined"
        p={compact ? 2 : 3}
        gap={2}
        surfaceRole={theme.backgroundImageUrl ? "card" : undefined}
        style={{
          borderRadius: compact ? 8 : 12,
          flexDirection: "row",
          alignItems: "flex-start",
        }}
      >
        <Box gap={compact ? 1 : 2} style={{ flex: 1, minWidth: 0 }}>
          {author && (
            <Box
              flexDirection="row"
              alignItems="center"
              gap={compact ? 1 : 1.5}
            >
              <UserAvatar
                user={author.user}
                member={author}
                size={compact ? 20 : "sm"}
              />
              <Typography level={compact ? "body-xs" : "body-sm"} weight="bold">
                {author.displayName}
              </Typography>
              {author.userId === space.ownerId && (
                <CrownSimpleIcon
                  size={compact ? 10 : 14}
                  weight="fill"
                  color={theme.colors.warning}
                />
              )}
            </Box>
          )}
          <Typography level={textLevel}>
            {parts.map((part, index) => (
              <Fragment key={index}>
                {index > 0 && (
                  <Typography
                    level={textLevel}
                    weight={600}
                    style={{
                      color: theme.colors.primary,
                      backgroundColor: formatColor(theme.colors.primary, {
                        alpha: 18,
                        format: "hexa",
                      }),
                    }}
                  >
                    {` @${viewerName} `}
                  </Typography>
                )}
                {part}
              </Fragment>
            ))}
          </Typography>
        </Box>
        {trailing}
      </Paper>
    );
  },
);
