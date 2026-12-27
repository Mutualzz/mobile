import * as Linking from "expo-linking";
import { observable } from "mobx";

export interface WidgetLink {
  channelId?: string;
  messageId?: string;
  spaceId?: string;
  eventId?: string;
}

const pendingLink = observable.box<WidgetLink | null>(null, { deep: false });

export function parseWidgetLink(url: string): WidgetLink | null {
  const { hostname, path, queryParams } = Linking.parse(url);
  const target = [hostname, path].filter(Boolean).join("/");
  if (target.replace(/^\/+/, "") !== "widget") return null;

  const param = (name: string) => {
    const value = queryParams?.[name];
    return typeof value === "string" && value ? value : undefined;
  };
  return {
    channelId: param("channelId"),
    messageId: param("messageId"),
    spaceId: param("spaceId"),
    eventId: param("eventId"),
  };
}

export const getPendingWidgetLink = () => pendingLink.get();

export function setPendingWidgetLink(link: WidgetLink | null) {
  pendingLink.set(link);
}
