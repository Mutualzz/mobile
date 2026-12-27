import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import {
  type APISpaceEvent,
  ChannelType,
  SpaceEventEntityType,
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import {
  ArrowsClockwiseIcon,
  CalendarBlankIcon,
  MapPinIcon,
  UsersIcon,
} from "phosphor-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";
import {
  eventChannel,
  formatEventTime,
  isSpaceEventLive,
  repeatLabel,
} from "./spaceEvents.utils";

const COVER_HEIGHT = 140;
const INFO_ICON_SIZE = 16;

interface Props {
  space: Space;
  event: APISpaceEvent;
  coverUrl?: string | null;
  fullDescription?: boolean;
  showInterested?: boolean;
  actions?: ReactNode;
  onOpen?: () => void;
}

const InfoRow = ({ icon, text }: { icon: ReactNode; text: string }) => (
  <Box flexDirection="row" alignItems="center" gap={1.5} minWidth={0}>
    {icon}
    <Typography
      level="body-sm"
      textColor="secondary"
      numberOfLines={1}
      style={{ flex: 1 }}
    >
      {text}
    </Typography>
  </Box>
);

export const SpaceEventCard = observer(
  ({
    space,
    event,
    coverUrl,
    fullDescription = false,
    showInterested = true,
    actions,
    onOpen,
  }: Props) => {
    const { theme } = useTheme();
    const { t, i18n } = useTranslation("space");
    const live = isSpaceEventLive(event);
    const channel = eventChannel(space, event);
    const iconColor = theme.typography.colors.secondary;
    const cover =
      coverUrl !== undefined
        ? coverUrl
        : event.image
          ? space.eventCoverUrl(event.image)
          : null;
    const timeText = live
      ? t("events.liveNow")
      : `${formatEventTime(event.startsAt, i18n.language)}${
          event.endsAt
            ? ` – ${formatEventTime(event.endsAt, i18n.language)}`
            : ""
        }`;

    return (
      <Box
        style={{
          overflow: "hidden",
          borderRadius: 12,
          borderWidth: 1,
          borderColor: formatColor(theme.colors.neutral, {
            alpha: 10,
            format: "hexa",
          }),
          backgroundColor: formatColor(theme.colors.neutral, {
            alpha: 6,
            format: "hexa",
          }),
        }}
      >
        <Pressable
          disabled={!onOpen}
          onPress={onOpen}
          accessibilityRole={onOpen ? "button" : undefined}
          accessibilityLabel={event.name}
        >
          {cover ? (
            <Image
              source={{ uri: cover }}
              contentFit="cover"
              style={{ width: "100%", height: COVER_HEIGHT }}
              accessibilityIgnoresInvertColors
            />
          ) : null}
          <Box p={3} gap={2}>
            <Box flexDirection="row" alignItems="center" gap={1.5}>
              <CalendarBlankIcon
                size={INFO_ICON_SIZE}
                weight="fill"
                color={live ? theme.colors.success : iconColor}
              />
              <Typography
                level="body-sm"
                weight={700}
                textColor={live ? theme.colors.success : "secondary"}
                style={{ flex: 1 }}
              >
                {timeText}
              </Typography>
            </Box>
            <Box gap={1}>
              <Typography level="h6" weight={700}>
                {event.name}
              </Typography>
              {event.description ? (
                <Typography
                  level="body-sm"
                  textColor="secondary"
                  numberOfLines={fullDescription ? undefined : 2}
                >
                  {event.description}
                </Typography>
              ) : null}
            </Box>
            <Box gap={1}>
              {event.entityType === SpaceEventEntityType.Voice ? (
                <InfoRow
                  icon={
                    <ChannelIcon
                      type={ChannelType.Voice}
                      size={INFO_ICON_SIZE}
                      color={iconColor}
                    />
                  }
                  text={
                    channel
                      ? markdownToPlainText(channel.name ?? "")
                      : t("events.unknownChannel")
                  }
                />
              ) : (
                <InfoRow
                  icon={
                    <MapPinIcon
                      size={INFO_ICON_SIZE}
                      weight="fill"
                      color={iconColor}
                    />
                  }
                  text={event.location ?? ""}
                />
              )}
              {event.recurrence ? (
                <InfoRow
                  icon={
                    <ArrowsClockwiseIcon
                      size={INFO_ICON_SIZE}
                      weight="bold"
                      color={iconColor}
                    />
                  }
                  text={repeatLabel(event.recurrence, i18n.language, t)}
                />
              ) : null}
              {showInterested ? (
                <InfoRow
                  icon={
                    <UsersIcon
                      size={INFO_ICON_SIZE}
                      weight="fill"
                      color={iconColor}
                    />
                  }
                  text={t("events.interestedCount", {
                    count: event.interestedCount,
                  })}
                />
              ) : null}
            </Box>
          </Box>
        </Pressable>
        {actions ? (
          <Box
            flexDirection="row"
            alignItems="center"
            justifyContent="flex-end"
            gap={1.25}
            px={3}
            pb={3}
          >
            {actions}
          </Box>
        ) : null}
      </Box>
    );
  },
);
