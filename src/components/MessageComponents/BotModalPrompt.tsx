import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { BotModalPage } from "./BotModalPage";

export const BotModalPrompt = observer(() => {
  const app = useAppStore();
  const { openWhenIdle } = useSheet();
  const { modal } = app.interactions;

  useEffect(() => {
    if (!modal) return;

    openWhenIdle(<BotModalPage payload={modal} />, {
      key: `bot-modal-${modal.id}`,
      title: modal.modal.title,
      size: "fit",
    });
    app.interactions.closeModal(modal.id);
  }, [app, modal, openWhenIdle]);

  return null;
});
