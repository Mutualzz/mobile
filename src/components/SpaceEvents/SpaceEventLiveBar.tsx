import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { CalendarStarIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { useSpaceEventDetailPage } from "./SpaceEventsPage";
import { isSpaceEventLive } from "./spaceEvents.utils";
import { useSpaceEvents } from "./useSpaceEvents";

interface Props {
  channel: Channel;
}

export const SpaceEventLiveBar = observer(({ channel }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { theme } = useTheme();
  const openDetail = useSpaceEventDetailPage();
  const space = channel.spaceId ? app.spaces.get(channel.spaceId) : undefined;
  const { data: events } = useSpaceEvents(space?.id ?? "", !!space);
  const liveEvent = events?.find(
    (event) => event.channelId === channel.id && isSpaceEventLive(event),
  );

  if (!space || !liveEvent) return null;

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={1.5}
      px={2}
      py={1}
      style={{
        borderRadius: 8,
        backgroundColor: formatColor(theme.colors.success, {
          alpha: 16,
          format: "hexa",
        }),
      }}
    >
      <CalendarStarIcon size={18} weight="fill" color={theme.colors.success} />
      <Box flex={1} minWidth={0}>
        <Typography
          level="body-xs"
          weight={700}
          textColor={theme.colors.success}
        >
          {t("events.liveBar")}
        </Typography>
        <Typography level="body-sm" weight={700} numberOfLines={1}>
          {liveEvent.name}
        </Typography>
      </Box>
      <Button
        size="sm"
        variant="soft"
        color="success"
        onPress={() => openDetail(space, liveEvent.id)}
      >
        {t("events.details")}
      </Button>
    </Box>
  );
});
