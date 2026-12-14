import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { SheetConfirmPage } from "@components/Sheet/SheetConfirmPage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useThreadAddMembersPage } from "@components/Thread/ThreadAddMembersPage";
import { useThreadMembersPage } from "@components/Thread/ThreadMembersPage";
import { useThreadSettingsPage } from "@components/Thread/ThreadSettingsPage";
import { useOpenThread } from "@hooks/useOpenThread";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { Channel } from "@stores/objects/Channel";
import { useMutation } from "@tanstack/react-query";
import { threadLabelKey } from "@utils/threads";
import { observer } from "mobx-react-lite";
import {
  ArchiveIcon,
  ArrowSquareOutIcon,
  CheckCircleIcon,
  GearSixIcon,
  LockSimpleIcon,
  LockSimpleOpenIcon,
  PushPinIcon,
  PushPinSlashIcon,
  SignInIcon,
  SignOutIcon,
  TrashIcon,
  UserPlusIcon,
  UsersIcon,
} from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

const ThreadDeletePage = ({ thread }: { thread: Channel }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { t } = useTranslation("chat");

  const { mutate: remove, isPending } = useMutation({
    mutationKey: ["delete-thread", thread.id],
    mutationFn: () => {
      return app.channels.deleteThread(thread.id);
    },
    onSuccess: () => {
      void page.closeAll();
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("threads.failed"))),
  });

  return (
    <SheetConfirmPage
      description={t(threadLabelKey(thread, "deleteBody"), {
        name: markdownToPlainText(thread.name),
      })}
      confirmLabel={t(threadLabelKey(thread, "delete"))}
      danger
      pending={isPending}
      onConfirm={() => remove()}
    />
  );
};

const ThreadActionsPage = observer(({ thread }: { thread: Channel }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const openThread = useOpenThread();
  const openSettings = useThreadSettingsPage();
  const openAddMembers = useThreadAddMembersPage();
  const openMembers = useThreadMembersPage();
  const { t } = useTranslation("chat");

  const readState = app.readStates.get(thread.id);
  const me = thread.space?.members.me;
  const canManage = !!me?.canManageThreads(thread);
  const canEditBasics = canManage || thread.isThreadOwner;
  const canAddMembers = !!me?.canAddThreadMembers(thread);
  const canSeeMembers = thread.isPrivateThread && !!me?.canViewChannel(thread);
  const canUnarchive =
    canManage || (thread.isThreadOwner && !thread.threadLocked);
  const isActive = app.viewedThreadId === thread.id;

  const onError = (error: unknown) =>
    app.toasts.error(formatRestError(error, t("threads.failed")));

  const { mutate: update, isPending: isUpdating } = useMutation({
    mutationKey: ["update-thread", thread.id],
    mutationFn: (changes: {
      archived?: boolean;
      locked?: boolean;
      pinned?: boolean;
    }) => app.channels.updateThread(thread.id, changes),
    onSuccess: () => void page.close(),
    onError,
  });

  const { mutate: toggleJoined, isPending: isJoining } = useMutation({
    mutationKey: ["thread-membership", thread.id],
    mutationFn: () =>
      thread.threadJoined
        ? app.channels.leaveThread(thread.id)
        : app.channels.joinThread(thread.id),
    onSuccess: () => {
      void page.close();
    },
    onError,
  });

  const isPending = isUpdating || isJoining;

  return (
    <SheetPage>
      <SheetSections>
        {!isActive || readState ? (
          <SheetSection>
            {!isActive ? (
              <SheetRow
                label={t(threadLabelKey(thread, "open"))}
                icon={ArrowSquareOutIcon}
                onPress={() => {
                  void page.close();
                  void openThread(thread.id);
                }}
              />
            ) : null}
            {readState ? (
              <SheetRow
                label={t("contextMenu.markAsRead")}
                icon={CheckCircleIcon}
                disabled={!readState.isUnread}
                onPress={() => {
                  void readState.ack();
                  void page.close();
                }}
              />
            ) : null}
          </SheetSection>
        ) : null}
        {canEditBasics || canManage || canAddMembers || canSeeMembers ? (
          <SheetSection>
            {canSeeMembers ? (
              <SheetRow
                label={t("threads.members")}
                icon={UsersIcon}
                caret
                onPress={() => openMembers(thread)}
              />
            ) : null}
            {canAddMembers ? (
              <SheetRow
                label={t("threads.addMembers")}
                icon={UserPlusIcon}
                caret
                onPress={() => openAddMembers(thread)}
              />
            ) : null}
            {canEditBasics ? (
              <SheetRow
                label={t(threadLabelKey(thread, "settings"))}
                icon={GearSixIcon}
                caret
                onPress={() => openSettings(thread)}
              />
            ) : null}
            {canEditBasics && (thread.threadArchived ? canUnarchive : true) ? (
              <SheetRow
                label={
                  thread.threadArchived
                    ? t(threadLabelKey(thread, "unarchive"))
                    : t(threadLabelKey(thread, "archive"))
                }
                icon={ArchiveIcon}
                disabled={isPending}
                onPress={() => update({ archived: !thread.threadArchived })}
              />
            ) : null}
            {canManage && thread.isForumPost ? (
              <SheetRow
                label={
                  thread.isPinnedPost
                    ? t("forum.unpinPost")
                    : t("forum.pinPost")
                }
                icon={thread.isPinnedPost ? PushPinSlashIcon : PushPinIcon}
                disabled={isPending}
                onPress={() => update({ pinned: !thread.isPinnedPost })}
              />
            ) : null}
            {canManage ? (
              <SheetRow
                label={
                  thread.threadLocked
                    ? t(threadLabelKey(thread, "unlock"))
                    : t(threadLabelKey(thread, "lock"))
                }
                icon={thread.threadLocked ? LockSimpleOpenIcon : LockSimpleIcon}
                disabled={isPending}
                onPress={() => update({ locked: !thread.threadLocked })}
              />
            ) : null}
          </SheetSection>
        ) : null}
        <SheetSection>
          {thread.threadJoined || !thread.isPrivateThread ? (
            <SheetRow
              label={
                thread.threadJoined
                  ? t(threadLabelKey(thread, "leave"))
                  : t("threads.join")
              }
              icon={thread.threadJoined ? SignOutIcon : SignInIcon}
              danger={thread.threadJoined}
              disabled={isPending}
              onPress={() => toggleJoined()}
            />
          ) : null}
          {canManage ? (
            <SheetRow
              label={t(threadLabelKey(thread, "delete"))}
              icon={TrashIcon}
              danger
              disabled={isPending}
              onPress={() =>
                page.push(<ThreadDeletePage thread={thread} />, {
                  key: `thread-delete-${thread.id}`,
                  title: t(threadLabelKey(thread, "deleteTitle")),
                })
              }
            />
          ) : null}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
});

export function useThreadActions() {
  const { push } = useSheetPage();

  return useCallback(
    (thread: Channel) =>
      push(<ThreadActionsPage thread={thread} />, {
        key: `thread-actions-${thread.id}`,
        header: "entity",
        entity: {
          avatar: <ChannelEntityIcon channel={thread} />,
          name: markdownToPlainText(thread.name),
          detail: thread.parent?.name
            ? `#${markdownToPlainText(thread.parent.name)}`
            : undefined,
          detailNode: thread.parent?.name ? (
            <ChannelName
              hash
              name={thread.parent.name}
              spaceId={thread.spaceId}
              level="body-xs"
              textColor="muted"
            />
          ) : undefined,
        },
      }),
    [push],
  );
}
