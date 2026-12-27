import { LinkPill } from "@components/Markdown/components/mention/LinkPill";
import { useSpaceEventsSheet } from "@components/SpaceEvents/SpaceEventsPage";
import { useSpaceEvents } from "@components/SpaceEvents/useSpaceEvents";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { CalendarBlankIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";

export const EventLink = observer(
  ({ spaceId, eventId }: { spaceId: Snowflake; eventId: Snowflake }) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const app = useAppStore();
    const openEvents = useSpaceEventsSheet();
    const space = app.spaces.get(spaceId);
    const { data: events } = useSpaceEvents(spaceId, !!space);
    const event = events?.find((candidate) => candidate.id === eventId);
    const label = event?.name ?? t("events.unknownEvent");

    return (
      <LinkPill
        accessibilityLabel={label}
        onOpen={space && event ? () => openEvents(space, event.id) : undefined}
      >
        <CalendarBlankIcon
          size={14}
          weight="bold"
          color={theme.typography.colors.primary}
        />
        <Typography level="body-sm" textColor={event ? "primary" : "secondary"}>
          {label}
        </Typography>
      </LinkPill>
    );
  },
);
