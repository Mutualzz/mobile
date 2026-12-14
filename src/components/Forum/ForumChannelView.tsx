import { IconButton } from "@components/IconButton";
import { useCreateForumPost } from "@components/Forum/CreateForumPostScreen";
import { ForumPostCard } from "@components/Forum/ForumPostCard";
import { useForumSortViewSheet } from "@components/Forum/ForumSortViewPage";
import { ForumTagPill } from "@components/Forum/ForumTags";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { Paper } from "@components/Paper";
import { useForum } from "@hooks/useForum";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import { ForumLayout, ForumSortOrder } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import {
  Box,
  CircularProgress,
  InputDefault,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { useQuery } from "@tanstack/react-query";
import { sortedForumTags } from "@utils/forums";
import { observer } from "mobx-react-lite";
import {
  ArrowsDownUpIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  XIcon,
} from "phosphor-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, ScrollView } from "react-native";

const FAB_SIZE = 56;

interface Props {
  channel: Channel;
  searchOpen: boolean;
  onCloseSearch: () => void;
}

export const ForumChannelView = observer(
  ({ channel, searchOpen, onCloseSearch }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const openCreatePost = useCreateForumPost();
    const openSortView = useForumSortViewSheet();
    const me = channel.space?.members.me;
    const canPost = !!me?.canSendMessages(channel);
    const { data: forum } = useForum(channel.id);
    const tags = sortedForumTags(forum?.tags);

    const [search, setSearch] = useState("");
    const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
    const [sortOrder, setSortOrder] = useState<ForumSortOrder | null>(null);
    const [layout, setLayout] = useState<ForumLayout | null>(null);
    const [archivedHasMore, setArchivedHasMore] = useState(true);
    const [archivedCursor, setArchivedCursor] = useState<Date | null>(null);
    const archivedQueryRef = useRef(0);
    const [loadingArchived, setLoadingArchived] = useState(false);

    const effectiveSort =
      sortOrder ?? forum?.defaultSortOrder ?? ForumSortOrder.LatestActivity;
    const effectiveLayout = layout ?? forum?.defaultLayout ?? ForumLayout.List;
    const isGallery = effectiveLayout === ForumLayout.Gallery;

    useEffect(() => {
      setSearch("");
      setSelectedTagIds([]);
      setSortOrder(null);
      setLayout(null);
    }, [channel.id]);

    const selectedTagKey = selectedTagIds.join(",");
    useEffect(() => {
      archivedQueryRef.current += 1;
      setArchivedCursor(null);
      setArchivedHasMore(true);
      setLoadingArchived(false);
    }, [channel.id, selectedTagKey]);

    const { isLoading } = useQuery({
      queryKey: ["forum-posts", channel.id],
      queryFn: async () => {
        await app.channels.fetchThreads(channel.id, false);
        return true;
      },
      staleTime: 60_000,
    });

    const posts = app.channels
      .threadsForParent(channel.id)
      .filter((post) => !me || me.canViewChannel(post));

    const visiblePosts = useMemo(() => {
      const query = search.trim().toLowerCase();
      return posts
        .filter(
          (post) =>
            selectedTagIds.length === 0 ||
            (post.thread?.appliedTagIds ?? []).some((tagId) =>
              selectedTagIds.includes(tagId),
            ),
        )
        .filter(
          (post) => !query || (post.name ?? "").toLowerCase().includes(query),
        )
        .sort((first, second) => {
          if (first.isPinnedPost !== second.isPinnedPost)
            return first.isPinnedPost ? -1 : 1;
          if (first.threadArchived !== second.threadArchived)
            return first.threadArchived ? 1 : -1;
          if (first.threadArchived && second.threadArchived)
            return (
              (second.thread?.archivedAt?.getTime() ?? 0) -
              (first.thread?.archivedAt?.getTime() ?? 0)
            );
          if (effectiveSort === ForumSortOrder.CreationDate)
            return second.createdAt.getTime() - first.createdAt.getTime();
          return (
            (second.thread?.lastActivityAt.getTime() ?? 0) -
            (first.thread?.lastActivityAt.getTime() ?? 0)
          );
        });
    }, [posts, search, selectedTagIds, effectiveSort]);

    const loadArchived = async () => {
      if (isLoading || loadingArchived || !archivedHasMore) return;
      const query = archivedQueryRef.current;
      setLoadingArchived(true);
      try {
        const result = await app.channels.fetchThreads(
          channel.id,
          true,
          archivedCursor,
          selectedTagIds,
        );
        if (query !== archivedQueryRef.current) return;
        const oldest = result.threads
          .map((thread) => thread.thread?.archivedAt?.getTime())
          .filter((time): time is number => time !== undefined)
          .sort((first, second) => first - second)[0];
        if (oldest !== undefined) setArchivedCursor(new Date(oldest));
        setArchivedHasMore(result.hasMore && oldest !== undefined);
      } catch (error) {
        if (query === archivedQueryRef.current)
          app.toasts.error(formatRestError(error, t("forum.loadFailed")));
      } finally {
        if (query === archivedQueryRef.current) setLoadingArchived(false);
      }
    };

    const closeSearch = () => {
      setSearch("");
      onCloseSearch();
    };

    const toggleTag = (tagId: string) =>
      setSelectedTagIds((previous) =>
        previous.includes(tagId)
          ? previous.filter((selectedId) => selectedId !== tagId)
          : [...previous, tagId],
      );

    const dividerColor = formatColor(theme.colors.neutral, {
      alpha: 16,
      format: "hexa",
    });

    const toolbar = (
      <Box
        py={2}
        style={{ borderBottomWidth: 1, borderBottomColor: dividerColor }}
      >
        {searchOpen ? (
          <Box flexDirection="row" alignItems="center" gap={2} px={3}>
            <Box flex={1}>
              <InputDefault
                value={search}
                onChangeText={setSearch}
                autoFocus
                autoCorrect={false}
                returnKeyType="search"
                placeholder={t("forum.searchPosts")}
                accessibilityLabel={t("forum.searchPosts")}
                startDecorator={<MagnifyingGlassIcon size={18} />}
              />
            </Box>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("search.close")}
              hitSlop={8}
              onPress={closeSearch}
            >
              <XIcon
                size={20}
                weight="bold"
                color={theme.typography.colors.secondary}
              />
            </Pressable>
          </Box>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Box flexDirection="row" alignItems="center" gap={1.5} px={3}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("forum.sortAndView")}
                onPress={() =>
                  openSortView({
                    sortOrder: effectiveSort,
                    layout: effectiveLayout,
                    onSortOrderChange: setSortOrder,
                    onLayoutChange: setLayout,
                  })
                }
              >
                {({ pressed }) => (
                  <Box
                    flexDirection="row"
                    alignItems="center"
                    gap={1.5}
                    px={3}
                    py={1.5}
                    style={{
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: dividerColor,
                      backgroundColor: formatColor(theme.colors.neutral, {
                        alpha: pressed ? 18 : 8,
                        format: "hexa",
                      }),
                    }}
                  >
                    <ArrowsDownUpIcon
                      size={16}
                      weight="bold"
                      color={theme.typography.colors.secondary}
                    />
                    <Typography
                      level="body-sm"
                      weight={600}
                      textColor="primary"
                    >
                      {t("forum.sortAndView")}
                    </Typography>
                  </Box>
                )}
              </Pressable>
              {tags.map((tag) => (
                <ForumTagPill
                  key={tag.id}
                  tag={tag}
                  selected={selectedTagIds.includes(tag.id)}
                  onToggle={() => toggleTag(tag.id)}
                />
              ))}
            </Box>
          </ScrollView>
        )}
      </Box>
    );

    const guidelines = channel.topic ? (
      <Paper
        variant="elevation"
        surfaceRole="card"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={3}
        gap={1}
        mb={3}
        style={{ borderRadius: 12 }}
      >
        <Typography level="body-xs" weight={700} textColor="secondary">
          {t("forum.guidelines")}
        </Typography>
        <MarkdownRenderer
          role="channel"
          multiline
          level="body-sm"
          value={channel.topic}
          spaceId={channel.spaceId}
        />
      </Paper>
    ) : null;

    const empty = isLoading ? null : (
      <Box alignItems="center" gap={1} py={6} px={4}>
        <Typography
          level="title-md"
          weight={700}
          style={{ textAlign: "center" }}
        >
          {posts.length === 0 ? t("forum.emptyTitle") : t("forum.noMatches")}
        </Typography>
        {posts.length === 0 ? (
          <Typography
            level="body-sm"
            textColor="muted"
            style={{ textAlign: "center" }}
          >
            {t("forum.emptyBody")}
          </Typography>
        ) : null}
      </Box>
    );

    return (
      <Box flex={1}>
        {toolbar}
        <Box flex={1} px={isGallery ? 2 : 3}>
          <FlatList
            key={isGallery ? "gallery" : "list"}
            data={visiblePosts}
            keyExtractor={(post) => post.id}
            numColumns={isGallery ? 2 : 1}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1 }}
            ListHeaderComponent={
              <Box pt={3} px={isGallery ? 1 : 0}>
                {guidelines}
              </Box>
            }
            ListEmptyComponent={empty}
            ListFooterComponent={
              isLoading || loadingArchived ? (
                <Box alignItems="center" py={4}>
                  <CircularProgress size="sm" />
                </Box>
              ) : (
                <Box py={2} />
              )
            }
            onEndReachedThreshold={0.5}
            onEndReached={() => void loadArchived()}
            renderItem={({ item: post }) => (
              <Box
                flex={isGallery ? 1 : undefined}
                pb={2.5}
                px={isGallery ? 1 : 0}
                style={isGallery ? { maxWidth: "50%" } : undefined}
              >
                <ForumPostCard
                  post={post}
                  forum={forum}
                  layout={isGallery ? "gallery" : "list"}
                />
              </Box>
            )}
          />
        </Box>
        {canPost ? (
          <Box position="absolute" right={4} bottom={4}>
            <IconButton
              color="primary"
              variant="solid"
              accessibilityLabel={t("forum.newPost")}
              onPress={() => openCreatePost(channel)}
              style={{
                width: FAB_SIZE,
                height: FAB_SIZE,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                shadowColor: "#000",
                shadowOpacity: 0.3,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              }}
            >
              <PlusIcon size={26} weight="bold" color="#fff" />
            </IconButton>
          </Box>
        ) : null}
      </Box>
    );
  },
);
