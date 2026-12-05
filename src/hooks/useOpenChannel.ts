import { useAppStore } from "@hooks/useStores";
import type { Channel } from "@stores/objects/Channel";
import { useRouter } from "expo-router";
import { useCallback } from "react";
import { Keyboard } from "react-native";

export function useOpenChannel() {
  const app = useAppStore();
  const router = useRouter();

  return useCallback(
    (channel: Channel) => {
      Keyboard.dismiss();
      app.channels.setActive(channel.id);

      if (channel.spaceId) {
        app.setChatPanel("spaces", "chat");
        app.channels.setMostRecentChannelForSpace(channel.spaceId, channel.id);
        router.dismissTo(`/spaces/channel/${channel.id}`);
        return;
      }

      app.setChatPanel("@me", "chat");
      app.channels.setMostRecentChannelForSpace("@me", channel.id);
      router.dismissTo(`/@me/${channel.id}`);
    },
    [app, router],
  );
}
