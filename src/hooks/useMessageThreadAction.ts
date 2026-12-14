import { useCreateThreadPage } from "@components/Thread/CreateThreadPage";
import { useOpenThread } from "@hooks/useOpenThread";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Message } from "@stores/objects/Message";
import { useTranslation } from "react-i18next";

export function useMessageThreadAction(message: Message) {
  const app = useAppStore();
  const page = useSheetPage();
  const openThread = useOpenThread();
  const openCreate = useCreateThreadPage();
  const { t } = useTranslation("chat");

  const channel = message.channelId
    ? app.channels.get(message.channelId)
    : undefined;
  if (!channel?.isTextChannel || !channel.spaceId) return null;

  const existingId =
    app.channels.threadForStarterMessage(message.id)?.id ??
    message.threadSummary?.id;
  if (existingId)
    return {
      label: t("threads.open"),
      run: async () => {
        await page.close();
        await openThread(existingId);
      },
    };

  if (!channel.space?.members.me?.canCreateThread(channel)) return null;
  return {
    label: t("threads.create"),
    run: async () => openCreate(channel, message),
  };
}
