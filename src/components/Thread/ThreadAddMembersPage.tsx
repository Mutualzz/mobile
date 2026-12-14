import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { InputDefault, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { threadMembersQueryKey } from "@utils/threads";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

const MAX_THREAD_MEMBERS_AT_ONCE = 10;
const MEMBER_AVATAR_SIZE = 32;

interface Props {
  thread: Channel;
  returnOnSuccess?: boolean;
}

const ThreadAddMembersPage = observer(({ thread, returnOnSuccess }: Props) => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const page = useSheetPage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [userIds, setUserIds] = useState<string[]>([]);
  const space = thread.space;
  const parent = thread.parent;

  useEffect(() => {
    space?.members.search(search);
  }, [space, search]);

  const { data: threadMembers, isLoading } = useQuery({
    queryKey: threadMembersQueryKey(thread.id),
    queryFn: () => app.channels.fetchThreadMembers(thread.id),
    staleTime: 30_000,
  });

  const threadMemberIds = new Set(
    (threadMembers ?? []).map((threadMember) => threadMember.userId),
  );

  const eligibleMembers =
    space?.members.all.filter(
      (member) =>
        !threadMemberIds.has(member.id) &&
        !!parent &&
        member.canViewChannel(parent),
    ) ?? [];

  const query = search.trim().toLowerCase();
  const members = query
    ? eligibleMembers.filter(
        (member) =>
          member.displayName.toLowerCase().includes(query) ||
          member.user?.username.toLowerCase().includes(query),
      )
    : eligibleMembers;

  const atSelectionLimit = userIds.length >= MAX_THREAD_MEMBERS_AT_ONCE;

  const toggleUserId = (userId: string) =>
    setUserIds((previous) => {
      if (previous.includes(userId))
        return previous.filter((selectedId) => selectedId !== userId);
      if (previous.length >= MAX_THREAD_MEMBERS_AT_ONCE) return previous;
      return [...previous, userId];
    });

  const { mutate: addMembers, isPending } = useMutation({
    mutationKey: ["add-thread-members", thread.id, userIds],
    mutationFn: async () => {
      for (const userId of userIds)
        await app.channels.addThreadMember(thread.id, userId);
    },
    onSuccess: () => {
      app.toasts.success(t("threads.addMembersSuccess"));
      if (returnOnSuccess) void page.pop();
      else void page.closeAll();
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("threads.failed"))),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: threadMembersQueryKey(thread.id),
      }),
  });

  return (
    <SheetPage
      scrollable={false}
      footer={
        <SheetFooter
          label={
            userIds.length > 0
              ? t("threads.addMembersButton", { count: userIds.length })
              : tCommon("add")
          }
          pending={isPending}
          disabled={userIds.length === 0}
          onPress={() => addMembers()}
        />
      }
    >
      <View style={styles.body}>
        <Typography level="body-sm" textColor="muted">
          {t("threads.addMembersDescription", {
            max: MAX_THREAD_MEMBERS_AT_ONCE,
            name: thread.name ?? "",
          })}
        </Typography>
        <InputDefault
          value={search}
          onChangeText={setSearch}
          placeholder={t("threads.addMembersSearch")}
          autoCapitalize="none"
        />
        <ScrollView
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SheetSections>
            {isLoading ? null : eligibleMembers.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("threads.addMembersNoEligible")}
              </Typography>
            ) : members.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("threads.addMembersEmptySearch")}
              </Typography>
            ) : (
              <SheetSection>
                {members.map((member) => {
                  const selected = userIds.includes(member.id);
                  return (
                    <SheetRow
                      key={member.id}
                      label={member.displayName}
                      description={
                        member.user ? `@${member.user.username}` : undefined
                      }
                      start={
                        <UserAvatar
                          user={member.user}
                          size={MEMBER_AVATAR_SIZE}
                        />
                      }
                      selectionRole="checkbox"
                      checked={selected}
                      disabled={!selected && atSelectionLimit}
                      onPress={() => toggleUserId(member.id)}
                    />
                  );
                })}
              </SheetSection>
            )}
          </SheetSections>
        </ScrollView>
      </View>
    </SheetPage>
  );
});

export function useThreadAddMembersPage() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (thread: Channel, returnOnSuccess = false) =>
      push(
        <ThreadAddMembersPage
          thread={thread}
          returnOnSuccess={returnOnSuccess}
        />,
        {
          key: `thread-add-members-${thread.id}`,
          title: t("threads.addMembers"),
        },
      ),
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
