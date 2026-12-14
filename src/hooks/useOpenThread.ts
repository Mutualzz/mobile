import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { useCallback } from "react";
import { Keyboard } from "react-native";

export function useOpenThread() {
  const app = useAppStore();
  const { navigate } = useAppNavigation();

  return useCallback(
    async (threadId: string) => {
      Keyboard.dismiss();
      const thread = await app.channels
        .resolve(threadId)
        .catch(() => undefined);
      if (!thread) return;
      if (app.viewedThreadId === thread.id) return;
      navigate(`/spaces/thread/${thread.id}`);
    },
    [app, navigate],
  );
}
