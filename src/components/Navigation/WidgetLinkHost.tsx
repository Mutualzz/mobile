import { useSpaceEventsSheet } from "@components/SpaceEvents/SpaceEventsPage";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { getPendingWidgetLink, setPendingWidgetLink } from "@utils/widgetLink";
import { type Href, usePathname } from "expo-router";
import { observer } from "mobx-react-lite";
import { useEffect, useRef } from "react";

export const WidgetLinkHost = observer(() => {
  const app = useAppStore();
  const pathname = usePathname();
  const { navigate } = useAppNavigation();
  const openEvents = useSpaceEventsSheet();
  const actionsRef = useRef({ navigate, openEvents, pathname });
  actionsRef.current = { navigate, openEvents, pathname };

  const link = getPendingWidgetLink();
  const isReady = app.isReady;
  const isGatewayReady = app.isGatewayReady;

  useEffect(() => {
    if (!link || !isReady) return;
    if (!app.token) {
      setPendingWidgetLink(null);
      return;
    }

    let canceled = false;

    const open = (href: string) => {
      const { navigate: openHref, pathname: currentPath } = actionsRef.current;
      openHref(href as Href, { replace: currentPath === "/" });
      setPendingWidgetLink(null);
    };

    const giveUp = () => {
      if (!isGatewayReady) return;
      if (actionsRef.current.pathname === "/") open("/@me");
      else setPendingWidgetLink(null);
    };

    const openChannel = async (channelId: string) => {
      const channel =
        app.channels.get(channelId) ??
        (await app.channels.resolve(channelId).catch(() => undefined));
      if (canceled) return;
      if (!channel) return giveUp();

      if (link.messageId) app.requestJumpToMessage(channelId, link.messageId);
      app.setChatPanel(channel.spaceId ? "spaces" : "@me", "chat");
      open(
        channel.spaceId ? `/spaces/channel/${channelId}` : `/@me/${channelId}`,
      );
    };

    const openSpace = (spaceId?: string) => {
      const space = spaceId ? app.spaces.get(spaceId) : undefined;
      if (!space) return giveUp();

      app.setSpacesDrawerOpen(true);
      open(`/spaces/${space.id}`);
      if (link.eventId) actionsRef.current.openEvents(space, link.eventId);
    };

    if (link.channelId) void openChannel(link.channelId);
    else openSpace(link.spaceId);

    return () => {
      canceled = true;
    };
  }, [app, link, isReady, isGatewayReady]);

  return null;
});
