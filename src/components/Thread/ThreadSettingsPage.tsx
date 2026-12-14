import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { ThreadAutoArchivePage } from "@components/Thread/CreateThreadPage";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  formatRestError,
  formatSlowmodeDuration,
  SLOWMODE_OPTIONS_SECONDS,
} from "@mutualzz/client";
import type { Channel } from "@stores/objects/Channel";
import { useMutation } from "@tanstack/react-query";
import {
  autoArchiveLabelKey,
  DEFAULT_THREAD_AUTO_ARCHIVE_MINUTES,
  threadLabelKey,
} from "@utils/threads";
import { ForumTagPicker } from "@components/Forum/ForumTags";
import { useForum } from "@hooks/useForum";
import { FORUM_POST_MAX_TAGS } from "@mutualzz/types";
import { sortedForumTags } from "@utils/forums";
import { Box, Typography } from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

const THREAD_NAME_MAX_LENGTH = 100;

const ThreadSlowmodePage = ({
  selected,
  onSelect,
}: {
  selected: number;
  onSelect: (seconds: number) => void;
}) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const page = useSheetPage();

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {SLOWMODE_OPTIONS_SECONDS.map((seconds) => (
            <SheetRow
              key={seconds}
              label={
                seconds === 0
                  ? t("channels.slowmodeOff")
                  : formatSlowmodeDuration(seconds, tCommon)
              }
              selectionRole="radio"
              checked={selected === seconds}
              onPress={() => {
                onSelect(seconds);
                page.pop();
              }}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

const ThreadSettingsPage = observer(({ thread }: { thread: Channel }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("chat");
  const { t: tSpace } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const me = thread.space?.members.me;
  const canManage = !!me?.canManageThreads(thread);
  const canEditBasics = canManage || thread.isThreadOwner;

  const [name, setName] = useState(thread.name ?? "");
  const [autoArchiveMinutes, setAutoArchiveMinutes] = useState(
    thread.thread?.autoArchiveMinutes ?? DEFAULT_THREAD_AUTO_ARCHIVE_MINUTES,
  );
  const [rateLimitPerUser, setRateLimitPerUser] = useState(
    thread.rateLimitPerUser,
  );
  const [invitable, setInvitable] = useState(thread.thread?.invitable ?? true);
  const [locked, setLocked] = useState(thread.threadLocked);
  const initialTagIds = thread.thread?.appliedTagIds ?? [];
  const [tagIds, setTagIds] = useState<string[]>(initialTagIds);
  const [pinned, setPinned] = useState(thread.isPinnedPost);
  const { data: forum } = useForum(thread.isForumPost ? thread.parentId : null);
  const forumTags = sortedForumTags(forum?.tags);
  const tagsChanged =
    tagIds.length !== initialTagIds.length ||
    tagIds.some((tagId) => !initialTagIds.includes(tagId));

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["thread-settings", thread.id],
    mutationFn: () => {
      const changes: Parameters<typeof app.channels.updateThread>[1] = {};
      const trimmedName = name.trim();
      if (canEditBasics && trimmedName && trimmedName !== thread.name)
        changes.name = trimmedName;
      if (
        canEditBasics &&
        autoArchiveMinutes !== thread.thread?.autoArchiveMinutes
      )
        changes.autoArchiveMinutes = autoArchiveMinutes;
      if (canManage && rateLimitPerUser !== thread.rateLimitPerUser)
        changes.rateLimitPerUser = rateLimitPerUser;
      if (
        thread.isPrivateThread &&
        canEditBasics &&
        invitable !== thread.thread?.invitable
      )
        changes.invitable = invitable;
      if (canManage && locked !== thread.threadLocked) changes.locked = locked;
      if (thread.isForumPost && canEditBasics && tagsChanged)
        changes.appliedTagIds = tagIds;
      if (thread.isForumPost && canManage && pinned !== thread.isPinnedPost)
        changes.pinned = pinned;
      if (Object.keys(changes).length === 0) return Promise.resolve(thread);
      return app.channels.updateThread(thread.id, changes);
    },
    onSuccess: () => void page.pop(),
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

  const openSlowmode = () =>
    page.push(
      <ThreadSlowmodePage
        selected={rateLimitPerUser}
        onSelect={setRateLimitPerUser}
      />,
      { key: "thread-slowmode", title: tSpace("channels.slowmode") },
    );

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={tCommon("save")}
          pending={isPending}
          onPress={() => save()}
        />
      }
    >
      <SheetSections>
        {canEditBasics ? (
          <SheetField
            label={t(threadLabelKey(thread, "name"))}
            maxLength={THREAD_NAME_MAX_LENGTH}
            value={name}
            onChangeText={setName}
          />
        ) : null}
        {thread.isForumPost && canEditBasics && forumTags.length > 0 ? (
          <Box gap={1.5}>
            <Typography level="body-sm" weight={500}>
              {t("forum.tags")}
            </Typography>
            <ForumTagPicker
              tags={forumTags}
              value={tagIds}
              onChange={setTagIds}
              canUseModerated={canManage}
              initialValue={initialTagIds}
              max={FORUM_POST_MAX_TAGS}
            />
          </Box>
        ) : null}
        <SheetSection>
          {canEditBasics ? (
            <SheetRow
              label={t("threads.autoArchive")}
              description={t(autoArchiveLabelKey(autoArchiveMinutes))}
              caret
              onPress={openAutoArchive}
            />
          ) : null}
          {canManage ? (
            <SheetRow
              label={tSpace("channels.slowmode")}
              description={
                rateLimitPerUser === 0
                  ? tSpace("channels.slowmodeOff")
                  : formatSlowmodeDuration(rateLimitPerUser, tCommon)
              }
              caret
              onPress={openSlowmode}
            />
          ) : null}
        </SheetSection>
        {(thread.isPrivateThread && canEditBasics) || canManage ? (
          <SheetSection>
            {thread.isPrivateThread && canEditBasics ? (
              <SheetRow
                label={t("threads.invitable")}
                description={t("threads.invitableHint")}
                switchValue={invitable}
                onPress={() => setInvitable((previous) => !previous)}
              />
            ) : null}
            {thread.isForumPost && canManage ? (
              <SheetRow
                label={t("forum.pinPost")}
                description={t("forum.pinHint")}
                switchValue={pinned}
                onPress={() => setPinned((previous) => !previous)}
              />
            ) : null}
            {canManage ? (
              <SheetRow
                label={t(threadLabelKey(thread, "lock"))}
                description={t(threadLabelKey(thread, "lockedNotice"))}
                switchValue={locked}
                onPress={() => setLocked((previous) => !previous)}
              />
            ) : null}
          </SheetSection>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
});

export function useThreadSettingsPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (thread: Channel) =>
      push(<ThreadSettingsPage thread={thread} />, {
        key: `thread-settings-${thread.id}`,
        title: t(threadLabelKey(thread, "settings")),
      }),
    [push, t],
  );
}
