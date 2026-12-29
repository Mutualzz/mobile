import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { GatewayInteractionModalCreatePayload } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type FieldAnswer,
  isFieldReady,
  startingAnswers,
  toSubmission,
} from "./botModalAnswers";
import { BotModalField } from "./BotModalField";

interface Props {
  payload: GatewayInteractionModalCreatePayload;
}

export const BotModalPage = observer(({ payload }: Props) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { fields } = payload.modal;
  const [answers, setAnswers] = useState(() => startingAnswers(fields));
  const [isSending, setIsSending] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const botName =
    app.users.get(payload.applicationId)?.displayName ?? t("unknown");

  const isReady = fields.every((field) =>
    isFieldReady(field, answers[field.customId]),
  );

  const changeAnswer = (customId: string, answer: FieldAnswer) =>
    setAnswers((current) => ({ ...current, [customId]: answer }));

  const submit = async () => {
    if (!isReady || isSending || isExpired) return;
    setIsSending(true);
    setError(null);

    try {
      const isAnswered = await app.interactions.submitModal(
        payload.id,
        toSubmission(fields, answers),
      );
      if (isAnswered) {
        void page.close();
        return;
      }
      setIsExpired(true);
      setError(t("commands.noResponse", { name: botName }));
    } catch (caught) {
      setError(formatRestError(caught, t("unknownError")));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SheetPage
      footer={
        <Box gap={2}>
          {error && (
            <Typography
              accessibilityRole="alert"
              level="body-sm"
              textColor={theme.colors.danger}
            >
              {error}
            </Typography>
          )}
          <SheetFooter
            label={t("components.submit")}
            pending={isSending}
            disabled={!isReady || isExpired}
            onPress={() => void submit()}
          />
        </Box>
      }
    >
      <Box gap={4}>
        <Typography level="body-sm" textColor="muted">
          {t("components.modalNotice", { name: botName })}
        </Typography>
        {fields.map((field) => (
          <BotModalField
            key={field.customId}
            field={field}
            channel={app.channels.get(payload.channelId)}
            answer={answers[field.customId]}
            onChange={(answer) => changeAnswer(field.customId, answer)}
          />
        ))}
      </Box>
    </SheetPage>
  );
});
