import { useAppStore } from "@hooks/useStores";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { openStreamViewer } from "./streamViewerState";

export function useWatchStream() {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const [joining, setJoining] = useState(false);

  const watch = useCallback(
    async (userId: string) => {
      setJoining(true);
      try {
        await app.voice.watchScreenShare(userId);
        openStreamViewer(userId);
      } catch {
        app.toasts.error(t("voice.errors.watchStreamFailed"));
      } finally {
        setJoining(false);
      }
    },
    [app, t],
  );

  return { watch, joining };
}
