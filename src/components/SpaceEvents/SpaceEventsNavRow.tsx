import { SidebarNavRow } from "@components/Channel/SidebarNavRow";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { CalendarBlankIcon } from "phosphor-react-native";
import { useTranslation } from "react-i18next";
import { useSpaceEventsSheet } from "./SpaceEventsPage";
import { isSpaceEventLive, visibleSpaceEvents } from "./spaceEvents.utils";
import { useSpaceEvents } from "./useSpaceEvents";

interface Props {
  space: Space;
}

export const SpaceEventsNavRow = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const openEvents = useSpaceEventsSheet();
  const { data } = useSpaceEvents(space.id);
  const events = visibleSpaceEvents(space, data);
  const liveCount = events.filter(isSpaceEventLive).length;

  return (
    <SidebarNavRow
      icon={CalendarBlankIcon}
      iconWeight="bold"
      label={
        events.length > 0
          ? t("events.count", { count: events.length })
          : t("events.title")
      }
      active={false}
      onPress={() => openEvents(space)}
      trailing={
        liveCount > 0 ? (
          <Typography
            level="body-xs"
            weight={700}
            textColor={theme.colors.success}
            style={{ textTransform: "uppercase" }}
          >
            {t("events.live")}
          </Typography>
        ) : undefined
      }
    />
  );
});
