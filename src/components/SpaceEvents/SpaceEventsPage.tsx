import { Button } from "@components/Button";
import { SheetPage } from "@components/Sheet/SheetPage";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import type { APISpaceEventForUser } from "@mutualzz/types";
import {
  Box,
  CircularProgress,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { CalendarPlusIcon } from "phosphor-react-native";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { SpaceEventActions } from "./SpaceEventActions";
import { SpaceEventCard } from "./SpaceEventCard";
import { useSpaceEventEditorPage } from "./SpaceEventEditorPage";
import { canCreateSpaceEvents, visibleSpaceEvents } from "./spaceEvents.utils";
import { useSpaceEventInterested, useSpaceEvents } from "./useSpaceEvents";

const Loading = () => (
  <Box py={6} style={{ alignItems: "center" }}>
    <CircularProgress size="sm" />
  </Box>
);

const InterestedList = observer(
  ({ space, event }: { space: Space; event: APISpaceEventForUser }) => {
    const { t } = useTranslation("space");
    const { data, isLoading } = useSpaceEventInterested(space.id, event.id);
    const entries = data ?? [];

    return (
      <Box gap={1.5}>
        <Typography
          level="body-xs"
          weight={700}
          textColor="secondary"
          style={{ textTransform: "uppercase" }}
        >
          {t("events.interestedTitle", { count: event.interestedCount })}
        </Typography>
        {isLoading ? (
          <Loading />
        ) : entries.length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("events.interestedEmpty")}
          </Typography>
        ) : (
          entries.map((entry) => {
            const member = space.members.get(entry.userId);
            const name =
              member?.displayName ??
              entry.user?.globalName ??
              entry.user?.username ??
              t("events.unknownUser");
            return (
              <Box
                key={entry.userId}
                flexDirection="row"
                alignItems="center"
                gap={2}
              >
                <UserAvatar user={entry.user} size="sm" />
                <Typography level="body-sm" weight={600} style={{ flex: 1 }}>
                  {name}
                </Typography>
              </Box>
            );
          })
        )}
      </Box>
    );
  },
);

const SpaceEventDetailPage = observer(
  ({ space, eventId }: { space: Space; eventId: string }) => {
    const { t } = useTranslation("space");
    const { data, isLoading } = useSpaceEvents(space.id);
    const event = visibleSpaceEvents(space, data).find(
      (candidate) => candidate.id === eventId,
    );
    const creator = event?.creatorId
      ? space.members.get(event.creatorId)
      : null;

    return (
      <SheetPage>
        {isLoading ? (
          <Loading />
        ) : !event ? (
          <Box py={6} style={{ alignItems: "center" }}>
            <Typography level="body-sm" textColor="muted">
              {t("events.unknownEvent")}
            </Typography>
          </Box>
        ) : (
          <Box gap={3} pb={1}>
            <SpaceEventCard
              space={space}
              event={event}
              fullDescription
              actions={<SpaceEventActions space={space} event={event} />}
            />
            {creator ? (
              <Typography level="body-sm" textColor="muted">
                {t("events.createdBy", { name: creator.displayName })}
              </Typography>
            ) : null}
            <InterestedList space={space} event={event} />
          </Box>
        )}
      </SheetPage>
    );
  },
);

const SpaceEventsListPage = observer(({ space }: { space: Space }) => {
  const page = useSheetPage();
  const { theme } = useTheme();
  const { t } = useTranslation("space");
  const openEditor = useSpaceEventEditorPage();
  const { data, isLoading } = useSpaceEvents(space.id);
  const events = visibleSpaceEvents(space, data);
  const canCreate = canCreateSpaceEvents(space, space.members.me);
  const title = t("events.count", { count: events.length });
  const { setTitle } = page;

  useEffect(() => {
    if (!isLoading) setTitle(title);
  }, [isLoading, setTitle, title]);

  const openEvent = (event: APISpaceEventForUser) =>
    page.push(<SpaceEventDetailPage space={space} eventId={event.id} />, {
      key: `space-event-${event.id}`,
      title: t("events.details"),
      size: "large",
    });

  return (
    <SheetPage>
      <Box gap={3} pb={1}>
        {canCreate ? (
          <Button
            color="primary"
            variant="solid"
            fullWidth
            startDecorator={
              <CalendarPlusIcon
                size={16}
                weight="fill"
                color={theme.colors.common.white}
              />
            }
            onPress={() => openEditor(space)}
          >
            {t("events.create")}
          </Button>
        ) : null}
        {isLoading ? (
          <Loading />
        ) : events.length === 0 ? (
          <Box py={6} gap={1.5} style={{ alignItems: "center" }}>
            <Typography level="h6" weight={700}>
              {t("events.empty")}
            </Typography>
            <Typography
              level="body-sm"
              textColor="secondary"
              style={{ textAlign: "center" }}
            >
              {canCreate ? t("events.emptyBody") : t("events.emptyBodyMember")}
            </Typography>
          </Box>
        ) : (
          events.map((event) => (
            <SpaceEventCard
              key={event.id}
              space={space}
              event={event}
              onOpen={() => openEvent(event)}
              actions={<SpaceEventActions space={space} event={event} />}
            />
          ))
        )}
      </Box>
    </SheetPage>
  );
});

export function useSpaceEventDetailPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space, eventId: string) =>
      push(<SpaceEventDetailPage space={space} eventId={eventId} />, {
        key: `space-event-${eventId}`,
        title: t("events.details"),
        size: "large",
      }),
    [push, t],
  );
}

export function useSpaceEventsSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("space");

  return useCallback(
    (space: Space, eventId?: string) =>
      eventId
        ? show(<SpaceEventDetailPage space={space} eventId={eventId} />, {
            key: `space-event-${eventId}`,
            title: t("events.details"),
            size: "large",
          })
        : show(<SpaceEventsListPage space={space} />, {
            key: `space-events-${space.id}`,
            title: t("events.title"),
            size: "large",
          }),
    [show, t],
  );
}
