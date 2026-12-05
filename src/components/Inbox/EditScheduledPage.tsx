import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { InputDefault } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

const MAX_CONTENT_LENGTH = 2000;
const INPUT_MIN_HEIGHT = 120;
const INPUT_MAX_HEIGHT = 260;

const EditScheduledPage = observer(
  ({ scheduledMessageId }: { scheduledMessageId: string }) => {
    const app = useAppStore();
    const page = useSheetPage();
    const { t } = useTranslation("chat");
    const scheduled = app.scheduledMessages.get(scheduledMessageId);
    const [content, setContent] = useState(scheduled?.content ?? "");
    const [saving, setSaving] = useState(false);

    const save = async () => {
      setSaving(true);
      const ack = await app.scheduledMessages.edit(scheduledMessageId, {
        content: content.trim(),
      });
      setSaving(false);
      if (ack.ok) void page.close();
    };

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={t("scheduledMessages.save")}
            pending={saving}
            disabled={!scheduled}
            onPress={() => void save()}
          />
        }
      >
        <InputDefault
          fullWidth
          multiline
          autoFocus
          maxLength={MAX_CONTENT_LENGTH}
          accessibilityLabel={t("scheduledMessages.editTitle")}
          value={content}
          onChangeText={setContent}
          style={{
            minHeight: INPUT_MIN_HEIGHT,
            maxHeight: INPUT_MAX_HEIGHT,
            textAlignVertical: "top",
          }}
        />
      </SheetPage>
    );
  },
);

export function useEditScheduledSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (scheduledMessageId: string) =>
      show(<EditScheduledPage scheduledMessageId={scheduledMessageId} />, {
        key: `edit-scheduled-${scheduledMessageId}`,
        title: t("scheduledMessages.editTitle"),
      }),
    [show, t],
  );
}
