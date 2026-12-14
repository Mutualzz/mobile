import { IconButton } from "@components/IconButton";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useThreadAddMembersPage } from "@components/Thread/ThreadAddMembersPage";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIThreadMember } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { threadMembersQueryKey } from "@utils/threads";
import { observer } from "mobx-react-lite";
import { XIcon } from "phosphor-react-native";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

const MEMBER_AVATAR_SIZE = 32;

interface RowProps {
  thread: Channel;
  threadMember: APIThreadMember;
  canRemove: boolean;
}

const ThreadMemberRow = observer(
  ({ thread, threadMember, canRemove }: RowProps) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const queryClient = useQueryClient();
    const member = thread.space?.members.get(threadMember.userId);
    const user = member?.user ?? threadMember.user;
    const displayName =
      member?.displayName ??
      threadMember.user?.globalName ??
      threadMember.user?.username ??
      "";

    const { mutate: removeMember, isPending } = useMutation({
      mutationKey: ["remove-thread-member", thread.id, threadMember.userId],
      mutationFn: () =>
        app.channels.removeThreadMember(thread.id, threadMember.userId),
      onSuccess: () =>
        app.toasts.success(
          t("threads.membersRemoveSuccess", { name: displayName }),
        ),
      onError: (error) =>
        app.toasts.error(formatRestError(error, t("threads.failed"))),
      onSettled: () =>
        queryClient.invalidateQueries({
          queryKey: threadMembersQueryKey(thread.id),
        }),
    });

    return (
      <SheetRow
        label={displayName}
        description={user ? `@${user.username}` : undefined}
        start={<UserAvatar user={user} size={MEMBER_AVATAR_SIZE} />}
        end={
          canRemove ? (
            <IconButton
              size="sm"
              variant="plain"
              color="danger"
              accessibilityLabel={t("threads.membersRemove")}
              disabled={isPending}
              onPress={() => removeMember()}
            >
              <XIcon weight="bold" />
            </IconButton>
          ) : undefined
        }
      />
    );
  },
);

const ThreadMembersPage = observer(({ thread }: { thread: Channel }) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const openAddMembers = useThreadAddMembersPage();

  const me = thread.space?.members.me;
  const canRemoveOthers =
    !!me?.canManageThreads(thread) || thread.isThreadOwner;
  const canAddMembers = !!me?.canAddThreadMembers(thread);

  const { data: threadMembers, isLoading } = useQuery({
    queryKey: threadMembersQueryKey(thread.id),
    queryFn: () => app.channels.fetchThreadMembers(thread.id),
    staleTime: 30_000,
  });
  const members = threadMembers ?? [];

  return (
    <SheetPage
      scrollable={false}
      footer={
        canAddMembers ? (
          <SheetFooter
            label={t("threads.addMembers")}
            onPress={() => openAddMembers(thread, true)}
          />
        ) : undefined
      }
    >
      <View style={styles.body}>
        <Typography level="body-sm" textColor="muted">
          {t("threads.membersDescription", { name: thread.name ?? "" })}
        </Typography>
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          <SheetSections>
            {isLoading ? null : members.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("threads.membersEmpty")}
              </Typography>
            ) : (
              <SheetSection>
                {members.map((threadMember) => (
                  <ThreadMemberRow
                    key={threadMember.userId}
                    thread={thread}
                    threadMember={threadMember}
                    canRemove={
                      canRemoveOthers && threadMember.userId !== app.account?.id
                    }
                  />
                ))}
              </SheetSection>
            )}
          </SheetSections>
        </ScrollView>
      </View>
    </SheetPage>
  );
});

export function useThreadMembersPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (thread: Channel) =>
      push(<ThreadMembersPage thread={thread} />, {
        key: `thread-members-${thread.id}`,
        title: t("threads.members"),
      }),
    [push, t],
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  list: {
    flex: 1,
  },
});
