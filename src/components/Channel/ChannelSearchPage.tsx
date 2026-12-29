import { missingAuthorKey } from "@utils/missingAuthor";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { MessageSearchFilterChips } from "@components/Channel/MessageSearchFilterChips";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { SheetPage } from "@components/Sheet/SheetPage";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { getMessageAuthorColor } from "@mutualzz/client";
import type { APIMessage } from "@mutualzz/types";
import { isMessageSearchQueryReady } from "@mutualzz/validators";
import {
  Button,
  InputDefault,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import { FlashList } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import {
  ArrowRightIcon,
  FolderIcon,
  HashIcon,
  MagnifyingGlassIcon,
  SortAscendingIcon,
  XIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View, type TextInput } from "react-native";

const AUTOFOCUS_DELAY_MS = 350;
const INPUT_ICON_HIT_SLOP = 12;
const RESULT_AVATAR_SIZE = 32;
const CONTENT_MAX_HEIGHT = 88;

type SortOrder = "new" | "old";

type SearchListItem =
  | {
      kind: "group";
      channelId: string;
      key: string;
      channelName: string;
      categoryName: string | null;
      spaceId: string | null;
    }
  | { kind: "message"; key: string; message: APIMessage };

function formatResultTime(createdAt: string | Date, yesterdayLabel: string) {
  const time = dayjs(createdAt);
  if (time.isSame(dayjs(), "day")) return time.format("h:mm A");
  if (time.isSame(dayjs().subtract(1, "day"), "day"))
    return `${yesterdayLabel} ${time.format("h:mm A")}`;
  return time.format("M/D/YYYY h:mm A");
}

const SearchGroupIcon = observer(
  ({
    channelId,
    category = false,
  }: {
    channelId: string;
    category?: boolean;
  }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const mutedColor = theme.typography.colors.muted;
    const channel = app.channels.get(channelId);

    if (category) {
      const parent = channel?.parent;
      return parent?.isCategory ? (
        <ChannelInlineIcon channel={parent} size={13} color={mutedColor} />
      ) : (
        <FolderIcon size={13} weight="fill" color={mutedColor} />
      );
    }

    return channel && !channel.isThread ? (
      <ChannelInlineIcon
        channel={channel}
        size={14}
        weight="bold"
        color={mutedColor}
      />
    ) : (
      <HashIcon size={14} weight="bold" color={mutedColor} />
    );
  },
);

const SearchResultRow = observer(
  ({
    message,
    channel,
    onPress,
  }: {
    message: APIMessage;
    channel: Channel;
    onPress: () => void;
  }) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const author = message.author;
    const member =
      author && channel.space ? channel.space.members.get(author.id) : null;
    const nameColor = author
      ? getMessageAuthorColor({
          showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
          primaryTextColor: theme.typography.colors.primary,
          roleColor: member?.highestRole?.color,
          accentColor:
            app.users.get(author.id)?.accentColor ?? author.accentColor,
        })
      : undefined;

    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.row,
          pressed ? { backgroundColor: theme.colors.surface } : null,
        ]}
      >
        <UserAvatar user={author ?? null} size={RESULT_AVATAR_SIZE} />
        <View style={styles.rowText}>
          <View style={styles.rowHeader}>
            <Typography
              level="body-sm"
              weight={600}
              truncate="single"
              style={{ flexShrink: 1, color: nameColor }}
            >
              {member?.displayName ??
                author?.globalName ??
                author?.username ??
                t(missingAuthorKey(message))}
            </Typography>
            <Typography level="body-xs" textColor="muted">
              {formatResultTime(
                message.createdAt,
                t("dateSeparator.yesterday"),
              )}
            </Typography>
          </View>
          {message.content ? (
            <View style={styles.rowContent}>
              <MarkdownRenderer
                variant="plain"
                textColor="primary"
                spaceId={message.spaceId ?? channel.spaceId}
                value={message.content}
              />
            </View>
          ) : (
            <Typography level="body-sm" textColor="muted">
              {t("search.noText")}
            </Typography>
          )}
        </View>
      </Pressable>
    );
  },
);

const ChannelSearchPage = observer(({ channel }: { channel: Channel }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const { navigate } = useAppNavigation();
  const { t } = useTranslation("chat");
  const inputRef = useRef<TextInput>(null);
  const [draft, setDraft] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("new");
  const space = channel.space;
  const queryReady = isMessageSearchQueryReady(submittedQuery);

  useEffect(() => {
    const timer = setTimeout(
      () => inputRef.current?.focus(),
      AUTOFOCUS_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, []);

  const { data = [], isFetching } = useQuery({
    queryKey: space
      ? ["space-search", space.id, submittedQuery]
      : ["channel-search", channel.id, submittedQuery],
    enabled: queryReady,
    queryFn: () =>
      app.rest.get<APIMessage[]>(
        space
          ? `spaces/${space.id}/messages/search?q=${encodeURIComponent(submittedQuery)}`
          : `channels/${channel.id}/messages/search?q=${encodeURIComponent(submittedQuery)}`,
      ),
  });

  const sorted = useMemo(
    () => (sortOrder === "new" ? data : [...data].reverse()),
    [data, sortOrder],
  );

  const items = useMemo<SearchListItem[]>(() => {
    if (!space) {
      return sorted.map((message) => ({
        kind: "message",
        key: message.id,
        message,
      }));
    }
    const groups = new Map<string, APIMessage[]>();
    for (const message of sorted) {
      const existing = groups.get(message.channelId);
      if (existing) existing.push(message);
      else groups.set(message.channelId, [message]);
    }
    const flattened: SearchListItem[] = [];
    for (const [channelId, messages] of groups) {
      const first = messages[0];
      flattened.push({
        kind: "group",
        key: `group-${channelId}`,
        channelId,
        channelName: first.channel?.name ?? channelId,
        categoryName: first.channel?.parent?.name ?? null,
        spaceId: first.channel?.spaceId ?? null,
      });
      for (const message of messages) {
        flattened.push({ kind: "message", key: message.id, message });
      }
    }
    return flattened;
  }, [sorted, space]);

  const submit = (value = draft) => {
    const trimmed = value.trim();
    if (!isMessageSearchQueryReady(trimmed)) return;
    setSubmittedQuery(trimmed);
  };

  const clear = () => {
    setDraft("");
    setSubmittedQuery("");
  };

  const changeFromChips = (value: string) => {
    setDraft(value);
    if (submittedQuery) submit(value);
  };

  const selectMessage = async (message: APIMessage) => {
    await page.close();
    if (message.channelId !== channel.id && channel.spaceId) {
      navigate(`/spaces/${channel.spaceId}/${message.channelId}`);
    }
    app.requestJumpToMessage(message.channelId, message.id);
  };

  const title = !queryReady
    ? t(space ? "search.hintFilters" : "search.hintConversationFilters")
    : isFetching
      ? t("search.searching")
      : t("search.resultsTitle", { count: data.length });

  const showSort = queryReady && data.length > 0 && !isFetching;
  const submitted =
    submittedQuery.length > 0 && submittedQuery === draft.trim();
  const mutedColor = theme.typography.colors.muted;

  return (
    <SheetPage scrollable={false}>
      <View style={styles.body}>
        <InputDefault
          ref={inputRef}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={() => submit()}
          returnKeyType="search"
          autoCapitalize="none"
          placeholder={t("search.placeholder", {
            space: space?.name ?? markdownToPlainText(channel.name),
          })}
          startDecorator={<MagnifyingGlassIcon size={16} color={mutedColor} />}
          endDecorator={
            submitted ? (
              <Pressable
                hitSlop={INPUT_ICON_HIT_SLOP}
                accessibilityRole="button"
                accessibilityLabel={t("search.close")}
                onPress={clear}
              >
                <XIcon size={16} color={mutedColor} />
              </Pressable>
            ) : draft.trim() ? (
              <Pressable
                hitSlop={INPUT_ICON_HIT_SLOP}
                accessibilityRole="button"
                accessibilityLabel={t("search.submit")}
                onPress={() => submit()}
              >
                <ArrowRightIcon size={16} color={mutedColor} />
              </Pressable>
            ) : null
          }
        />
        <MessageSearchFilterChips
          query={draft}
          onQueryChange={changeFromChips}
          channel={channel}
        />
        <View style={styles.resultsHeader}>
          <MagnifyingGlassIcon size={16} color={mutedColor} />
          <Typography level="body-sm" weight={600} style={styles.headerTitle}>
            {title}
          </Typography>
          {showSort ? (
            <Button
              size="sm"
              variant="plain"
              color="neutral"
              startDecorator={<SortAscendingIcon size={16} />}
              onPress={() =>
                setSortOrder((current) => (current === "new" ? "old" : "new"))
              }
            >
              {sortOrder === "new"
                ? t("search.sortNewest")
                : t("search.sortOldest")}
            </Button>
          ) : null}
        </View>
        {queryReady && !isFetching && data.length === 0 ? (
          <View style={styles.empty}>
            <MagnifyingGlassIcon
              size={28}
              weight="bold"
              color={mutedColor}
              style={{ opacity: 0.35 }}
            />
            <Typography level="body-sm" textColor="muted">
              {t("search.empty")}
            </Typography>
          </View>
        ) : (
          <View style={styles.list}>
            <FlashList
              data={isFetching ? [] : items}
              keyExtractor={(item) => item.key}
              getItemType={(item) => item.kind}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) =>
                item.kind === "group" ? (
                  <View style={styles.groupHeader}>
                    <View style={styles.groupName}>
                      <SearchGroupIcon channelId={item.channelId} />
                      <ChannelName
                        name={item.channelName}
                        spaceId={item.spaceId}
                        level="body-xs"
                        textStyle={{ fontWeight: "700" }}
                      />
                    </View>
                    <View style={styles.groupName}>
                      <SearchGroupIcon channelId={item.channelId} category />
                      {item.categoryName ? (
                        <ChannelName
                          name={item.categoryName}
                          spaceId={item.spaceId}
                          level="body-xs"
                          textColor="muted"
                        />
                      ) : (
                        <Typography level="body-xs" textColor="muted">
                          {t("search.textChannels")}
                        </Typography>
                      )}
                    </View>
                  </View>
                ) : (
                  <SearchResultRow
                    message={item.message}
                    channel={channel}
                    onPress={() => void selectMessage(item.message)}
                  />
                )
              }
            />
          </View>
        )}
      </View>
    </SheetPage>
  );
});

export function useChannelSearchSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (channel: Channel) =>
      show(<ChannelSearchPage channel={channel} />, {
        key: `channel-search-${channel.id}`,
        title: t("header.search"),
        subtitle:
          channel.space?.name ??
          (markdownToPlainText(channel.name) || undefined),
        size: "tall",
      }),
    [show, t],
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
  },
  headerTitle: {
    flex: 1,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 8,
  },
  list: {
    flex: 1,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingTop: 12,
    paddingBottom: 4,
  },
  groupName: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 1,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  rowContent: {
    maxHeight: CONTENT_MAX_HEIGHT,
    overflow: "hidden",
  },
});
