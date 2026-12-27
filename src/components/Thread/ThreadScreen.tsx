import { useChannelPinsSheet } from "@components/Channel/ChannelPinsPage";
import { useChannelSearchSheet } from "@components/Channel/ChannelSearchPage";
import { ChannelName } from "@components/Channel/ChannelName";
import {
  ChatHeader,
  ChatHeaderAction,
  ChatHeaderBackButton,
  ChatHeaderChannelIcon,
} from "@components/Chat/ChatHeader";
import { useMemberListSheet } from "@components/MemberList/MemberListPanel";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { ChatComposerPane } from "@components/Message/ChatComposerPane";
import { NsfwLockedNotice } from "@components/NsfwLockedNotice";
import { Screen } from "@components/Screen/Screen";
import { SpaceLockdownOverlay } from "@components/Space/SpaceLockdownOverlay";
import { useThreadActions } from "@components/Thread/ThreadActionsPage";
import { useScreenComposer } from "@hooks/useScreenComposer";
import { useAppStore } from "@hooks/useStores";
import { Box, CircularProgress, useTheme } from "@mutualzz/ui-native";
import { useFocusEffect, useRouter } from "expo-router";
import { threadLabelKey } from "@utils/threads";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ForumAppliedTags } from "@components/Forum/ForumTags";
import { useForum } from "@hooks/useForum";
import { observer } from "mobx-react-lite";
import {
  DotsThreeIcon,
  MagnifyingGlassIcon,
  PushPinIcon,
  UsersIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

interface Props {
  threadId: string;
}

export const ThreadScreen = observer(({ threadId }: Props) => {
  const app = useAppStore();
  const router = useRouter();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const composerActive = useScreenComposer();
  const openSearch = useChannelSearchSheet();
  const openPins = useChannelPinsSheet();
  const openMembers = useMemberListSheet();
  const openThreadActions = useThreadActions();
  const thread = app.channels.get(threadId);
  const { data: forum } = useForum(
    thread?.isForumPost ? thread.parentId : null,
  );
  const [resolveFailed, setResolveFailed] = useState(false);
  const wasKnownRef = useRef(false);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    const parentId = app.channels.get(threadId)?.parentId;
    router.replace(parentId ? `/spaces/channel/${parentId}` : "/spaces");
  }, [app, router, threadId]);

  useEffect(() => {
    if (thread) {
      wasKnownRef.current = true;
      return;
    }
    if (wasKnownRef.current) {
      setResolveFailed(true);
      return;
    }
    let canceled = false;
    app.channels.resolve(threadId).then(
      (resolved) => {
        if (!canceled && !resolved) setResolveFailed(true);
      },
      () => {
        if (!canceled) setResolveFailed(true);
      },
    );
    return () => {
      canceled = true;
    };
  }, [app, thread, threadId]);

  const lostAccess = Boolean(
    thread &&
    thread.space?.members.me &&
    !thread.space.members.me.canViewChannel(thread),
  );
  useEffect(() => {
    if (resolveFailed || lostAccess) goBack();
  }, [resolveFailed, lostAccess, goBack]);

  useFocusEffect(
    useCallback(() => {
      app.setViewedThreadId(threadId);
      return () => {
        if (app.viewedThreadId === threadId) app.setViewedThreadId(null);
      };
    }, [app, threadId]),
  );

  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const screenStyle = {
    flex: 1,
    flexDirection: "column" as const,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  };
  const backButton = (
    <ChatHeaderBackButton label={tCommon("back")} onPress={goBack} />
  );

  if (!thread?.spaceId) {
    return (
      <Screen style={screenStyle}>
        <ChatHeader leading={backButton} title={t("threads.title")} />
        <Box
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <CircularProgress />
        </Box>
      </Screen>
    );
  }

  const space = thread.space;
  const spaceLocked = space?.isNsfwLocked ?? false;
  const locked = spaceLocked || thread.isNsfwLocked;
  const parent = thread.parent;

  return (
    <Box style={{ flex: 1, position: "relative" }}>
      <Screen
        surfaceRole={hasWallpaper ? "content" : undefined}
        elevation={hasWallpaper ? 0 : undefined}
        style={screenStyle}
      >
        <ChatHeader
          leading={backButton}
          icon={<ChatHeaderChannelIcon channel={thread} />}
          title={
            <MarkdownRenderer
              role="label"
              level="label-sm"
              textStyle={{ fontWeight: "700" }}
              value={thread.name ?? ""}
              spaceId={thread.spaceId}
            />
          }
          subtitle={
            parent ? (
              <Pressable accessibilityRole="link" onPress={goBack}>
                <Box flexDirection="row" alignItems="center" gap={1}>
                  {parent.isForum || parent.hasVisibleIcon ? (
                    <ChannelInlineIcon channel={parent} size={12} />
                  ) : null}
                  <ChannelName
                    hash={!parent.isForum && !parent.hasVisibleIcon}
                    name={parent.name}
                    spaceId={thread.spaceId}
                    level="body-xs"
                    textColor="muted"
                  />
                </Box>
              </Pressable>
            ) : null
          }
          actions={
            locked ? null : (
              <>
                <ChatHeaderAction
                  label={t("header.search")}
                  onPress={() => openSearch(thread)}
                  icon={<MagnifyingGlassIcon weight="bold" />}
                />
                <ChatHeaderAction
                  label={t("header.pins")}
                  onPress={() => openPins(thread)}
                  icon={<PushPinIcon weight="fill" />}
                />
                {parent?.spaceId ? (
                  <ChatHeaderAction
                    label={t("header.memberList.show")}
                    onPress={() => openMembers(parent)}
                    icon={<UsersIcon weight="fill" />}
                  />
                ) : null}
                <ChatHeaderAction
                  label={t(threadLabelKey(thread, "settings"))}
                  onPress={() => openThreadActions(thread)}
                  icon={<DotsThreeIcon weight="bold" />}
                />
              </>
            )
          }
        />
        {!locked &&
        thread.isForumPost &&
        (thread.isPinnedPost ||
          (forum && (thread.thread?.appliedTagIds.length ?? 0) > 0)) ? (
          <Box
            flexDirection="row"
            alignItems="center"
            flexWrap="wrap"
            gap={1}
            px={3}
            py={1.5}
          >
            {thread.isPinnedPost ? (
              <PushPinIcon
                size={16}
                weight="fill"
                color={theme.colors.primary}
              />
            ) : null}
            {forum ? (
              <ForumAppliedTags
                tags={forum.tags}
                appliedTagIds={thread.thread?.appliedTagIds ?? []}
              />
            ) : null}
          </Box>
        ) : null}
        {locked ? (
          <NsfwLockedNotice kind={spaceLocked ? "space" : "channel"} />
        ) : (
          <ChatComposerPane channel={thread} composerActive={composerActive} />
        )}
      </Screen>
      {space && <SpaceLockdownOverlay space={space} />}
    </Box>
  );
});
