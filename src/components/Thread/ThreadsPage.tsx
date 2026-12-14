import { Button } from "@components/Button";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useCreateThreadPage } from "@components/Thread/CreateThreadPage";
import { useOpenThread } from "@hooks/useOpenThread";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { Box, ButtonGroup, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { ArchiveIcon, LockSimpleIcon } from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

type ThreadsTab = "active" | "archived";

const ThreadListRow = observer(
  ({ thread, onOpen }: { thread: Channel; onOpen: () => void }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const unread = !!app.readStates.get(thread.id)?.isUnread;
    const mutedColor = theme.typography.colors.muted;

    return (
      <SheetRow
        label={markdownToPlainText(thread.name)}
        labelNode={
          <Typography
            level="body-md"
            weight={unread ? 700 : 500}
            numberOfLines={1}
          >
            {markdownToPlainText(thread.name)}
          </Typography>
        }
        description={t("threads.messages", {
          count: thread.thread?.messageCount ?? 0,
        })}
        start={<ChannelIcon type={thread.type} size={18} />}
        end={
          thread.threadLocked || thread.threadArchived ? (
            <Box flexDirection="row" alignItems="center" gap={1}>
              {thread.threadLocked ? (
                <LockSimpleIcon size={14} weight="fill" color={mutedColor} />
              ) : null}
              {thread.threadArchived ? (
                <ArchiveIcon size={14} weight="fill" color={mutedColor} />
              ) : null}
            </Box>
          ) : undefined
        }
        onPress={onOpen}
      />
    );
  },
);

const ThreadsPage = observer(({ channel }: { channel: Channel }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const openThread = useOpenThread();
  const openCreate = useCreateThreadPage();
  const { t } = useTranslation("chat");
  const [tab, setTab] = useState<ThreadsTab>("active");
  const me = channel.space?.members.me;
  const canCreate = !!me?.canCreateThread(channel);

  useQuery({
    queryKey: ["threads", channel.id, "active"],
    queryFn: async () => {
      await app.channels.fetchThreads(channel.id, false);
      return true;
    },
  });

  const archivedQuery = useInfiniteQuery({
    queryKey: ["threads", channel.id, "archived"],
    queryFn: ({ pageParam }) =>
      app.channels.fetchThreads(
        channel.id,
        true,
        pageParam ? new Date(pageParam) : null,
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore) return undefined;
      const oldest = lastPage.threads[lastPage.threads.length - 1];
      return oldest?.thread?.archivedAt?.toISOString() ?? undefined;
    },
    enabled: tab === "archived",
  });

  const activeThreads = app.channels
    .activeThreadsForParent(channel.id)
    .filter((thread) => !me || me.canViewChannel(thread));
  const archivedIds = new Set(
    (archivedQuery.data?.pages ?? []).flatMap((archivedPage) =>
      archivedPage.threads.map((thread) => thread.id),
    ),
  );
  const archivedThreads = app.channels
    .threadsForParent(channel.id)
    .filter((thread) => thread.threadArchived && archivedIds.has(thread.id))
    .sort(
      (first, second) =>
        (second.thread?.archivedAt?.getTime() ?? 0) -
        (first.thread?.archivedAt?.getTime() ?? 0),
    );
  const shown = tab === "active" ? activeThreads : archivedThreads;

  const open = async (thread: Channel) => {
    await page.close();
    void openThread(thread.id);
  };

  return (
    <SheetPage
      footer={
        canCreate ? (
          <SheetFooter
            label={t("threads.create")}
            onPress={() => openCreate(channel)}
          />
        ) : undefined
      }
    >
      <SheetSections>
        <ButtonGroup orientation="horizontal" spacing={6}>
          {(["active", "archived"] as const).map((option) => (
            <Button
              key={option}
              size="sm"
              variant={tab === option ? "soft" : "plain"}
              onPress={() => setTab(option)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === option }}
            >
              {option === "active"
                ? t("threads.active")
                : t("threads.archived")}
            </Button>
          ))}
        </ButtonGroup>
        {shown.length === 0 ? (
          <Box py={6}>
            <Typography
              level="body-sm"
              textColor="muted"
              style={{ textAlign: "center" }}
            >
              {tab === "active"
                ? t("threads.emptyActive")
                : t("threads.emptyArchived")}
            </Typography>
          </Box>
        ) : (
          <SheetSection>
            {shown.map((thread) => (
              <ThreadListRow
                key={thread.id}
                thread={thread}
                onOpen={() => void open(thread)}
              />
            ))}
          </SheetSection>
        )}
        {tab === "archived" && archivedQuery.hasNextPage ? (
          <Button
            size="sm"
            variant="soft"
            color="neutral"
            disabled={archivedQuery.isFetchingNextPage}
            onPress={() => void archivedQuery.fetchNextPage()}
          >
            {t("threads.loadMore")}
          </Button>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
});

export function useThreadsSheet() {
  const { push } = useSheetPage();
  const { t } = useTranslation("chat");

  return useCallback(
    (channel: Channel) =>
      push(<ThreadsPage channel={channel} />, {
        key: `threads-${channel.id}`,
        title: t("threads.title"),
        subtitle: channel.name
          ? `#${markdownToPlainText(channel.name)}`
          : undefined,
        subtitleNode: (
          <ChannelName
            hash
            name={channel.name}
            spaceId={channel.spaceId}
            level="body-xs"
            textColor="muted"
          />
        ),
      }),
    [push, t],
  );
}
