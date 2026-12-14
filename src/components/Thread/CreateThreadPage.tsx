import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useOpenThread } from "@hooks/useOpenThread";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { Channel } from "@stores/objects/Channel";
import type { Message } from "@stores/objects/Message";
import { useMutation } from "@tanstack/react-query";
import {
  autoArchiveLabelKey,
  DEFAULT_THREAD_AUTO_ARCHIVE_MINUTES,
  THREAD_AUTO_ARCHIVE_OPTIONS,
} from "@utils/threads";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

const STARTER_NAME_LENGTH = 40;
const THREAD_NAME_MAX_LENGTH = 100;

const nameFromMessage = (message?: Message) => {
  const text = markdownToPlainText(message?.content ?? "").trim();
  return text.length > STARTER_NAME_LENGTH
    ? `${text.slice(0, STARTER_NAME_LENGTH).trimEnd()}…`
    : text;
};

export const ThreadAutoArchivePage = ({
  selected,
  onSelect,
}: {
  selected: number;
  onSelect: (minutes: number) => void;
}) => {
  const { t } = useTranslation("chat");
  const page = useSheetPage();

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {THREAD_AUTO_ARCHIVE_OPTIONS.map((minutes) => (
            <SheetRow
              key={minutes}
              label={t(autoArchiveLabelKey(minutes))}
              selectionRole="radio"
              checked={selected === minutes}
              onPress={() => {
                onSelect(minutes);
                page.pop();
              }}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

const CreateThreadPage = observer(
  ({
    parent,
    starterMessage,
  }: {
    parent: Channel;
    starterMessage?: Message;
  }) => {
    const app = useAppStore();
    const page = useSheetPage();
    const openThread = useOpenThread();
    const { t } = useTranslation("chat");
    const [name, setName] = useState(() => nameFromMessage(starterMessage));
    const [isPrivate, setIsPrivate] = useState(false);
    const [autoArchiveMinutes, setAutoArchiveMinutes] = useState(
      DEFAULT_THREAD_AUTO_ARCHIVE_MINUTES,
    );

    const me = parent.space?.members.me;
    const canCreatePrivate =
      !starterMessage && !!me?.canCreateThread(parent, true);

    const { mutate: create, isPending } = useMutation({
      mutationKey: ["create-thread", parent.id, starterMessage?.id],
      mutationFn: () =>
        app.channels.createThread(parent.id, {
          name: name.trim(),
          private: isPrivate || undefined,
          messageId: starterMessage?.id,
          autoArchiveMinutes,
        }),
      onSuccess: async (thread) => {
        thread.setThreadJoined(true);
        await page.closeAll();
        void openThread(thread.id);
      },
      onError: (error) =>
        app.toasts.error(formatRestError(error, t("threads.failed"))),
    });

    const openAutoArchive = () =>
      page.push(
        <ThreadAutoArchivePage
          selected={autoArchiveMinutes}
          onSelect={setAutoArchiveMinutes}
        />,
        { key: "thread-auto-archive", title: t("threads.autoArchive") },
      );

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={t("threads.create")}
            disabled={!name.trim()}
            pending={isPending}
            onPress={() => create()}
          />
        }
      >
        <SheetSections>
          <SheetField
            label={t("threads.name")}
            autoFocus
            maxLength={THREAD_NAME_MAX_LENGTH}
            placeholder={t("threads.namePlaceholder")}
            value={name}
            onChangeText={setName}
          />
          <SheetSection>
            <SheetRow
              label={t("threads.autoArchive")}
              description={t(autoArchiveLabelKey(autoArchiveMinutes))}
              caret
              onPress={openAutoArchive}
            />
            {canCreatePrivate ? (
              <SheetRow
                label={t("threads.private")}
                description={t("threads.privateHint")}
                switchValue={isPrivate}
                onPress={() => setIsPrivate((previous) => !previous)}
              />
            ) : null}
          </SheetSection>
        </SheetSections>
      </SheetPage>
    );
  },
);

export function useCreateThreadPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (parent: Channel, starterMessage?: Message) =>
      push(
        <CreateThreadPage parent={parent} starterMessage={starterMessage} />,
        {
          key: `create-thread-${starterMessage?.id ?? parent.id}`,
          title: t("threads.createTitle"),
        },
      ),
    [push, t],
  );
}
