import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useForum } from "@hooks/useForum";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import {
  formatRestError,
  formatSlowmodeDuration,
  SLOWMODE_OPTIONS_SECONDS,
} from "@mutualzz/client";
import {
  type APIForum,
  FORUM_MAX_TAGS,
  ForumLayout,
  ForumSortOrder,
} from "@mutualzz/types";
import { FORUM_TAG_NAME_MAX_LENGTH } from "@mutualzz/validators";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Expression } from "@stores/objects/Expression";
import { useMutation } from "@tanstack/react-query";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { forumQueryKey, sortedForumTags } from "@utils/forums";
import { observer } from "mobx-react-lite";
import {
  PlusIcon,
  ShieldCheckIcon,
  SmileyIcon,
  TrashIcon,
} from "phosphor-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

interface EmojiValue {
  emojiId: string | null;
  emojiName: string | null;
}

interface DraftTag extends EmojiValue {
  key: string;
  id?: string;
  name: string;
  moderated: boolean;
}

interface ForumDraft {
  defaultReactionEmoji: EmojiValue | null;
  defaultSortOrder: ForumSortOrder;
  defaultLayout: ForumLayout;
  defaultThreadRateLimitPerUser: number;
  requireTag: boolean;
  tags: DraftTag[];
}

let newTagCounter = 0;

const pickDraft = (
  forum: APIForum | undefined,
  channel: Channel,
): ForumDraft => ({
  defaultReactionEmoji:
    forum?.defaultReactionEmojiId || forum?.defaultReactionEmojiName
      ? {
          emojiId: forum.defaultReactionEmojiId,
          emojiName: forum.defaultReactionEmojiName,
        }
      : null,
  defaultSortOrder: forum?.defaultSortOrder ?? ForumSortOrder.LatestActivity,
  defaultLayout: forum?.defaultLayout ?? ForumLayout.List,
  defaultThreadRateLimitPerUser: forum?.defaultThreadRateLimitPerUser ?? 0,
  requireTag: channel.requiresTag,
  tags: sortedForumTags(forum?.tags).map((tag) => ({
    key: tag.id,
    id: tag.id,
    name: tag.name,
    emojiId: tag.emojiId,
    emojiName: tag.emojiName,
    moderated: tag.moderated,
  })),
});

const useSpaceEmojiPicker = (spaceId: string | null | undefined) => {
  const openPicker = useExpressionPickerPage();
  return (key: string, onPick: (value: EmojiValue) => void) =>
    openPicker(
      key,
      {
        onSelectEmoji: (emoji: PickerEmoji, skinTone: SkinTone) => {
          const unified =
            (skinTone && emoji.skinVariations?.[skinTone]?.unified) ||
            emoji.unified;
          onPick({ emojiId: null, emojiName: unifiedToEmoji(unified) });
        },
        onSelectCustomEmoji: (expression: Expression) =>
          onPick({ emojiId: expression.id, emojiName: null }),
        onSelectGif: () => undefined,
        onSelectSticker: () => undefined,
        customEmojiFilter: (expression) => expression.spaceId === spaceId,
      },
      "emoji",
      { emojiOnly: true },
    );
};

const ForumTagEditPage = ({
  channel,
  tag,
  onDone,
  onRemove,
}: {
  channel: Channel;
  tag: DraftTag;
  onDone: (tag: DraftTag) => void;
  onRemove?: () => void;
}) => {
  const page = useSheetPage();
  const pickEmoji = useSpaceEmojiPicker(channel.spaceId);
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const [draft, setDraft] = useState(tag);
  const hasEmoji = !!draft.emojiId || !!draft.emojiName;

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={tCommon("apply")}
          disabled={!draft.name.trim()}
          onPress={() => {
            onDone({ ...draft, name: draft.name.trim() });
            page.pop();
          }}
        />
      }
    >
      <SheetSections>
        <SheetField
          label={t("forum.tagName")}
          autoFocus={!tag.name}
          maxLength={FORUM_TAG_NAME_MAX_LENGTH}
          placeholder={t("forum.tagName")}
          value={draft.name}
          onChangeText={(name) =>
            setDraft((previous) => ({ ...previous, name }))
          }
        />
        <SheetSection>
          <SheetRow
            label={t("forum.tagEmoji")}
            start={
              hasEmoji ? (
                <ForumTagEmoji
                  emojiId={draft.emojiId}
                  emojiName={draft.emojiName}
                  size={20}
                />
              ) : undefined
            }
            icon={hasEmoji ? undefined : SmileyIcon}
            caret
            onPress={() =>
              pickEmoji(`forum-tag-${draft.key}`, (value) =>
                setDraft((previous) => ({ ...previous, ...value })),
              )
            }
          />
          {hasEmoji ? (
            <SheetRow
              label={tCommon("remove")}
              onPress={() =>
                setDraft((previous) => ({
                  ...previous,
                  emojiId: null,
                  emojiName: null,
                }))
              }
            />
          ) : null}
          <SheetRow
            label={t("forum.moderated")}
            description={t("forum.moderatedHint")}
            switchValue={draft.moderated}
            onPress={() =>
              setDraft((previous) => ({
                ...previous,
                moderated: !previous.moderated,
              }))
            }
          />
        </SheetSection>
        {onRemove ? (
          <SheetSection>
            <SheetRow
              label={t("forum.removeTag")}
              icon={TrashIcon}
              danger
              onPress={() => {
                onRemove();
                page.pop();
              }}
            />
          </SheetSection>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
};

const RadioPage = <Value extends number>({
  options,
  selected,
  onSelect,
}: {
  options: { value: Value; label: string }[];
  selected: Value;
  onSelect: (value: Value) => void;
}) => {
  const page = useSheetPage();
  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {options.map((option) => (
            <SheetRow
              key={option.value}
              label={option.label}
              selectionRole="radio"
              checked={selected === option.value}
              onPress={() => {
                onSelect(option.value);
                page.pop();
              }}
            />
          ))}
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

export const ChannelForumPage = observer(
  ({ channel }: { channel: Channel }) => {
    const app = useAppStore();
    const page = useSheetPage();
    const pickEmoji = useSpaceEmojiPicker(channel.spaceId);
    const { t } = useTranslation("space");
    const { t: tChat } = useTranslation("chat");
    const { t: tCommon } = useTranslation("common");
    const { data: forum, isLoading } = useForum(channel.id);
    const [base, setBase] = useState(() => pickDraft(forum, channel));
    const [draft, setDraft] = useState(base);
    const [error, setError] = useState<string | null>(null);
    const { setUnsaved } = page;

    useEffect(() => {
      if (!forum) return;
      const next = pickDraft(forum, channel);
      setBase(next);
      setDraft(next);
    }, [forum, channel]);

    const dirty = JSON.stringify(draft) !== JSON.stringify(base);
    useEffect(() => {
      setUnsaved(dirty);
    }, [dirty, setUnsaved]);

    const tagNames = draft.tags.map((tag) => tag.name.trim().toLowerCase());
    const tagsValid =
      tagNames.every((name) => name.length > 0) &&
      new Set(tagNames).size === tagNames.length;

    const { mutate: save, isPending } = useMutation({
      mutationKey: ["update-forum", channel.id],
      mutationFn: () =>
        app.rest.patch<APIForum>(`/channels/${channel.id}/forum`, {
          defaultReactionEmoji: draft.defaultReactionEmoji
            ? {
                id: draft.defaultReactionEmoji.emojiId,
                name: draft.defaultReactionEmoji.emojiName,
              }
            : null,
          defaultSortOrder: draft.defaultSortOrder,
          defaultLayout: draft.defaultLayout,
          defaultThreadRateLimitPerUser: draft.defaultThreadRateLimitPerUser,
          requireTag: draft.requireTag,
          tags: draft.tags.map((tag) => ({
            id: tag.id,
            name: tag.name.trim(),
            emojiId: tag.emojiId,
            emojiName: tag.emojiName,
            moderated: tag.moderated,
          })),
        }),
      onMutate: () => setError(null),
      onSuccess: (updated) => {
        app.queryClient.setQueryData(forumQueryKey(channel.id), updated);
        setUnsaved(false);
        page.pop();
      },
      onError: (saveError) =>
        setError(formatRestError(saveError, tCommon("errors.unknown"))),
    });

    const editTag = (tag: DraftTag, isNew: boolean) =>
      page.push(
        <ForumTagEditPage
          channel={channel}
          tag={tag}
          onDone={(updated) =>
            setDraft((previous) => ({
              ...previous,
              tags: isNew
                ? [...previous.tags, updated]
                : previous.tags.map((existing) =>
                    existing.key === updated.key ? updated : existing,
                  ),
            }))
          }
          onRemove={
            isNew
              ? undefined
              : () =>
                  setDraft((previous) => ({
                    ...previous,
                    tags: previous.tags.filter(
                      (existing) => existing.key !== tag.key,
                    ),
                  }))
          }
        />,
        {
          key: `forum-tag-${tag.key}`,
          title: isNew ? t("forum.addTag") : tag.name,
        },
      );

    const sortOptions = [
      {
        value: ForumSortOrder.LatestActivity,
        label: tChat("forum.sortLatestActivity"),
      },
      {
        value: ForumSortOrder.CreationDate,
        label: tChat("forum.sortCreationDate"),
      },
    ];
    const layoutOptions = [
      { value: ForumLayout.List, label: tChat("forum.layoutList") },
      { value: ForumLayout.Gallery, label: tChat("forum.layoutGallery") },
    ];
    const slowmodeOptions = SLOWMODE_OPTIONS_SECONDS.map((seconds) => ({
      value: seconds,
      label:
        seconds === 0
          ? t("channels.slowmodeOff")
          : formatSlowmodeDuration(seconds, tCommon),
    }));
    const labelOf = <Value extends number>(
      options: { value: Value; label: string }[],
      value: Value,
    ) => options.find((option) => option.value === value)?.label;

    const reaction = draft.defaultReactionEmoji;

    return (
      <SheetPage
        footer={
          <SheetFooter
            label={tCommon("save")}
            pending={isPending}
            disabled={!dirty || !tagsValid || isLoading}
            onPress={() => save()}
          />
        }
      >
        <SheetSections>
          <SheetSection label={t("forum.tags")}>
            {draft.tags.map((tag) => (
              <SheetRow
                key={tag.key}
                label={tag.name || t("forum.tagName")}
                start={
                  tag.emojiId || tag.emojiName ? (
                    <ForumTagEmoji
                      emojiId={tag.emojiId}
                      emojiName={tag.emojiName}
                      size={18}
                    />
                  ) : undefined
                }
                end={tag.moderated ? <ShieldCheckIcon size={16} /> : undefined}
                caret
                onPress={() => editTag(tag, false)}
              />
            ))}
            {draft.tags.length < FORUM_MAX_TAGS ? (
              <SheetRow
                label={t("forum.addTag")}
                icon={PlusIcon}
                onPress={() =>
                  editTag(
                    {
                      key: `new-${(newTagCounter += 1)}`,
                      name: "",
                      emojiId: null,
                      emojiName: null,
                      moderated: false,
                    },
                    true,
                  )
                }
              />
            ) : null}
          </SheetSection>
          <Box px={1}>
            <Typography level="body-xs" textColor="muted">
              {t("forum.tagsHint", { count: FORUM_MAX_TAGS })}
            </Typography>
          </Box>
          <SheetSection>
            <SheetRow
              label={t("forum.requireTag")}
              description={t("forum.requireTagHint")}
              switchValue={draft.requireTag}
              onPress={() =>
                setDraft((previous) => ({
                  ...previous,
                  requireTag: !previous.requireTag,
                }))
              }
            />
          </SheetSection>
          <SheetSection>
            <SheetRow
              label={t("forum.defaultReaction")}
              description={t("forum.defaultReactionHint")}
              start={
                reaction ? (
                  <ForumTagEmoji
                    emojiId={reaction.emojiId}
                    emojiName={reaction.emojiName}
                    size={20}
                  />
                ) : undefined
              }
              icon={reaction ? undefined : SmileyIcon}
              caret
              onPress={() =>
                pickEmoji(`forum-reaction-${channel.id}`, (value) =>
                  setDraft((previous) => ({
                    ...previous,
                    defaultReactionEmoji: value,
                  })),
                )
              }
            />
            {reaction ? (
              <SheetRow
                label={t("forum.clearDefaultReaction")}
                onPress={() =>
                  setDraft((previous) => ({
                    ...previous,
                    defaultReactionEmoji: null,
                  }))
                }
              />
            ) : null}
          </SheetSection>
          <SheetSection>
            <SheetRow
              label={t("forum.defaultSort")}
              description={labelOf(sortOptions, draft.defaultSortOrder)}
              caret
              onPress={() =>
                page.push(
                  <RadioPage
                    options={sortOptions}
                    selected={draft.defaultSortOrder}
                    onSelect={(value) =>
                      setDraft((previous) => ({
                        ...previous,
                        defaultSortOrder: value,
                      }))
                    }
                  />,
                  { key: "forum-default-sort", title: t("forum.defaultSort") },
                )
              }
            />
            <SheetRow
              label={t("forum.defaultLayout")}
              description={labelOf(layoutOptions, draft.defaultLayout)}
              caret
              onPress={() =>
                page.push(
                  <RadioPage
                    options={layoutOptions}
                    selected={draft.defaultLayout}
                    onSelect={(value) =>
                      setDraft((previous) => ({
                        ...previous,
                        defaultLayout: value,
                      }))
                    }
                  />,
                  {
                    key: "forum-default-layout",
                    title: t("forum.defaultLayout"),
                  },
                )
              }
            />
            <SheetRow
              label={t("forum.defaultPostSlowmode")}
              description={labelOf(
                slowmodeOptions,
                draft.defaultThreadRateLimitPerUser,
              )}
              caret
              onPress={() =>
                page.push(
                  <RadioPage
                    options={slowmodeOptions}
                    selected={draft.defaultThreadRateLimitPerUser}
                    onSelect={(value) =>
                      setDraft((previous) => ({
                        ...previous,
                        defaultThreadRateLimitPerUser: value,
                      }))
                    }
                  />,
                  {
                    key: "forum-default-slowmode",
                    title: t("forum.defaultPostSlowmode"),
                  },
                )
              }
            />
          </SheetSection>
          <Box px={1}>
            <Typography level="body-xs" textColor="muted">
              {t("forum.defaultLayoutHint")}
            </Typography>
          </Box>
          {error ? (
            <Typography level="body-sm" color="danger" variant="plain">
              {error}
            </Typography>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  },
);
