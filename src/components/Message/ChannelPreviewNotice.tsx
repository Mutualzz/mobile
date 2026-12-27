import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { EyeIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

export function previewTargetIn(
  app: ReturnType<typeof useAppStore>,
  channel: Channel | undefined,
): Channel | null {
  if (!channel?.spaceId) return null;
  const target = channel.isThread ? (channel.parent ?? null) : channel;
  if (!target) return null;
  return app.channelFollows.isHidden(channel.spaceId, target) ? target : null;
}

export const ChannelPreviewNotice = observer(
  ({ channel }: { channel: Channel }) => {
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const app = useAppStore();

    const follow = () => {
      if (!channel.spaceId) return;
      app.channelFollows
        .setFollowed(channel.spaceId, channel, true)
        .catch(() => app.toasts.error(t("composer.followFailed")));
    };

    return (
      <Box
        flexDirection="row"
        alignItems="center"
        gap={0.75}
        ml="auto"
        style={{ flexShrink: 1 }}
      >
        <EyeIcon
          size={14}
          weight="fill"
          color={theme.typography.colors.secondary}
        />
        <Typography level="body-xs" textColor="muted" style={{ flexShrink: 1 }}>
          {t("composer.previewNotice")}
        </Typography>
        <Button size="sm" variant="soft" color="primary" onPress={follow}>
          {t("composer.follow")}
        </Button>
      </Box>
    );
  },
);
