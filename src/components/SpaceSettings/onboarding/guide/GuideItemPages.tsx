import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { SheetField } from "@components/Sheet/SheetField";
import { SheetFooter } from "@components/Sheet/SheetFooter";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import {
  everyoneCanSend,
  everyoneCanView,
  isOnboardingChannel,
} from "@components/SpaceOnboarding/spaceOnboarding.utils";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheetPage } from "@hooks/useSheet";
import {
  SPACE_GUIDE_RESOURCE_DESCRIPTION_MAX_LENGTH,
  SPACE_GUIDE_RESOURCE_TITLE_MAX_LENGTH,
  SPACE_GUIDE_TODO_TITLE_MAX_LENGTH,
  SPACE_GUIDE_WELCOME_MAX_LENGTH,
  SPACE_GUIDE_WELCOME_MENTION,
  SpaceGuideTodoAction,
} from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { observer } from "mobx-react-lite";
import { HashIcon, SmileyIcon, TrashIcon } from "phosphor-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  EMPTY_IMAGE_DRAFT,
  SpaceImageField,
} from "../../profile/SpaceImageField";
import {
  type GuideResourceDraft,
  type GuideTodoDraft,
  isResourceComplete,
  isTodoComplete,
} from "./guideDraft";

const RESOURCE_IMAGE_ASPECT = 16 / 9;

export const guideTodoChannels = (space: Space, action: SpaceGuideTodoAction) =>
  space.channels.filter(
    (channel) =>
      isOnboardingChannel(channel) &&
      (action === SpaceGuideTodoAction.Chat
        ? everyoneCanSend(space, channel)
        : everyoneCanView(space, channel)),
  );

export const guideResourceChannels = (space: Space) =>
  space.channels.filter(
    (channel) =>
      isOnboardingChannel(channel) &&
      everyoneCanView(space, channel) &&
      !everyoneCanSend(space, channel),
  );

export const guideWelcomeAuthors = (space: Space) => [
  ...new Map(
    [
      space.members.get(space.ownerId),
      ...space.members.all.filter((member) =>
        member.hasPermission("ManageSpace"),
      ),
    ]
      .filter((member): member is SpaceMember => !!member)
      .map((member) => [member.userId, member]),
  ).values(),
];

const FieldLabel = ({
  label,
  description,
}: {
  label: string;
  description?: string;
}) => (
  <Box gap={0.25} px={1}>
    <Typography
      level="body-xs"
      weight={700}
      textColor="secondary"
      style={{ textTransform: "uppercase" }}
    >
      {label}
    </Typography>
    {description ? (
      <Typography level="body-xs" textColor="muted">
        {description}
      </Typography>
    ) : null}
  </Box>
);

const PageFrame = ({
  complete,
  isNew,
  onSave,
  onDelete,
  children,
}: {
  complete: boolean;
  isNew: boolean;
  onSave: () => void;
  onDelete?: () => void;
  children: ReactNode;
}) => {
  const page = useSheetPage();
  const { t } = useTranslation("common");

  return (
    <SheetPage
      footer={
        <SheetFooter
          label={t("save")}
          disabled={!complete}
          onPress={() => {
            onSave();
            void page.close();
          }}
        />
      }
    >
      <SheetSections>
        {children}
        {!isNew && onDelete && (
          <SheetSection>
            <SheetRow
              label={t("delete")}
              icon={TrashIcon}
              danger
              onPress={() => {
                onDelete();
                void page.close();
              }}
            />
          </SheetSection>
        )}
      </SheetSections>
    </SheetPage>
  );
};

const ChannelPickerPage = ({
  channels,
  selected,
  onSelect,
}: {
  channels: Channel[];
  selected: string | null;
  onSelect: (channelId: string) => void;
}) => {
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const { theme } = useTheme();

  return (
    <SheetPage>
      <SheetSections>
        {channels.length === 0 ? (
          <Box px={1} py={1.5}>
            <Typography level="body-sm" textColor="muted">
              {t("onboarding.answer.noMatches")}
            </Typography>
          </Box>
        ) : (
          <SheetSection>
            {channels.map((channel) => (
              <SheetRow
                key={channel.id}
                label={channel.name ?? ""}
                labelNode={
                  <ChannelName
                    name={channel.name}
                    spaceId={channel.spaceId}
                    level="body-md"
                  />
                }
                start={
                  <ChannelInlineIcon
                    channel={channel}
                    size={18}
                    color={theme.typography.colors.secondary}
                  />
                }
                selectionRole="radio"
                checked={selected === channel.id}
                onPress={() => {
                  onSelect(channel.id);
                  page.pop();
                }}
              />
            ))}
          </SheetSection>
        )}
      </SheetSections>
    </SheetPage>
  );
};

const ChannelSelectRow = ({
  pickerKey,
  channels,
  value,
  label,
  onChange,
}: {
  pickerKey: string;
  channels: Channel[];
  value: string | null;
  label: string;
  onChange: (channelId: string) => void;
}) => {
  const page = useSheetPage();
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const channel = channels.find((item) => item.id === value);

  return (
    <SheetSection>
      <SheetRow
        label={channel?.name ?? t("guide.settings.pickChannel")}
        labelNode={
          channel ? (
            <ChannelName
              name={channel.name}
              spaceId={channel.spaceId}
              level="body-md"
            />
          ) : undefined
        }
        start={
          channel ? (
            <ChannelInlineIcon
              channel={channel}
              size={18}
              color={theme.typography.colors.secondary}
            />
          ) : undefined
        }
        icon={channel ? undefined : HashIcon}
        caret
        accessibilityLabel={label}
        onPress={() =>
          page.push(
            <ChannelPickerPage
              channels={channels}
              selected={value}
              onSelect={onChange}
            />,
            { key: pickerKey, title: label, size: "tall" },
          )
        }
      />
    </SheetSection>
  );
};

export const GuideTodoPage = observer(
  ({
    space,
    initial,
    isNew,
    onSave,
    onDelete,
  }: {
    space: Space;
    initial: GuideTodoDraft;
    isNew: boolean;
    onSave: (todo: GuideTodoDraft) => void;
    onDelete: () => void;
  }) => {
    const { t } = useTranslation(["space", "common"]);
    const openExpressionPicker = useExpressionPickerPage();
    const [todo, setTodo] = useState(initial);
    const update = (changes: Partial<GuideTodoDraft>) =>
      setTodo((current) => ({ ...current, ...changes }));
    const channels = guideTodoChannels(space, todo.action);
    const channelValid =
      !!todo.channelId &&
      channels.some((channel) => channel.id === todo.channelId);
    const hasEmoji = !!todo.emojiId || !!todo.emojiUnicode;

    const pickEmoji = () =>
      openExpressionPicker(
        `guide-todo-emoji-${todo.key}`,
        {
          onSelectEmoji: (emoji: PickerEmoji, skinTone: SkinTone) => {
            const unified =
              (skinTone && emoji.skinVariations?.[skinTone]?.unified) ||
              emoji.unified;
            update({ emojiId: null, emojiUnicode: unifiedToEmoji(unified) });
          },
          onSelectCustomEmoji: (expression: Expression) =>
            update({ emojiId: expression.id, emojiUnicode: null }),
          onSelectGif: () => undefined,
          onSelectSticker: () => undefined,
          customEmojiFilter: (expression) => expression.spaceId === space.id,
        },
        "emoji",
        { emojiOnly: true },
      );

    return (
      <PageFrame
        complete={isTodoComplete(todo) && channelValid}
        isNew={isNew}
        onSave={() => onSave({ ...todo, title: todo.title.trim() })}
        onDelete={onDelete}
      >
        <Box gap={1}>
          <FieldLabel label={t("guide.settings.todoAction")} />
          <SheetSection>
            {[
              {
                action: SpaceGuideTodoAction.View,
                label: t("guide.settings.actionView"),
              },
              {
                action: SpaceGuideTodoAction.Chat,
                label: t("guide.settings.actionChat"),
              },
            ].map((option) => (
              <SheetRow
                key={option.action}
                label={option.label}
                selectionRole="radio"
                checked={todo.action === option.action}
                onPress={() => update({ action: option.action })}
              />
            ))}
          </SheetSection>
        </Box>
        <Box gap={1}>
          <FieldLabel
            label={t("guide.settings.channel")}
            description={
              todo.action === SpaceGuideTodoAction.Chat
                ? t("guide.settings.chatChannelHint")
                : t("guide.settings.viewChannelHint")
            }
          />
          <ChannelSelectRow
            pickerKey={`guide-todo-channel-${todo.key}`}
            channels={channels}
            value={channelValid ? todo.channelId : null}
            label={t("guide.settings.channel")}
            onChange={(channelId) => update({ channelId })}
          />
        </Box>
        <SheetField
          label={t("guide.settings.todoTitle")}
          value={todo.title}
          maxLength={SPACE_GUIDE_TODO_TITLE_MAX_LENGTH}
          placeholder={t("guide.settings.todoTitlePlaceholder")}
          onChangeText={(title) => update({ title })}
        />
        <SheetSection>
          <SheetRow
            label={t("guide.settings.emoji")}
            start={
              hasEmoji ? (
                <ForumTagEmoji
                  emojiId={todo.emojiId}
                  emojiName={todo.emojiUnicode}
                  size={20}
                />
              ) : undefined
            }
            icon={hasEmoji ? undefined : SmileyIcon}
            caret
            onPress={pickEmoji}
          />
          {hasEmoji ? (
            <SheetRow
              label={t("common:remove")}
              onPress={() => update({ emojiId: null, emojiUnicode: null })}
            />
          ) : null}
        </SheetSection>
      </PageFrame>
    );
  },
);

export const GuideResourcePage = observer(
  ({
    space,
    initial,
    isNew,
    onSave,
    onDelete,
  }: {
    space: Space;
    initial: GuideResourceDraft;
    isNew: boolean;
    onSave: (resource: GuideResourceDraft) => void;
    onDelete: () => void;
  }) => {
    const { t } = useTranslation("space");
    const [resource, setResource] = useState(initial);
    const update = (changes: Partial<GuideResourceDraft>) =>
      setResource((current) => ({ ...current, ...changes }));
    const channels = guideResourceChannels(space);
    const channelValid =
      !!resource.channelId &&
      channels.some((channel) => channel.id === resource.channelId);

    return (
      <PageFrame
        complete={isResourceComplete(resource) && channelValid}
        isNew={isNew}
        onSave={() =>
          onSave({
            ...resource,
            title: resource.title.trim(),
            description: resource.description.trim(),
          })
        }
        onDelete={onDelete}
      >
        <Box gap={1}>
          <FieldLabel
            label={t("guide.settings.channel")}
            description={t("guide.settings.resourceChannelHint")}
          />
          <ChannelSelectRow
            pickerKey={`guide-resource-channel-${resource.key}`}
            channels={channels}
            value={channelValid ? resource.channelId : null}
            label={t("guide.settings.channel")}
            onChange={(channelId) => update({ channelId })}
          />
        </Box>
        <SheetField
          label={t("guide.settings.resourceTitle")}
          value={resource.title}
          maxLength={SPACE_GUIDE_RESOURCE_TITLE_MAX_LENGTH}
          placeholder={t("guide.settings.resourceTitlePlaceholder")}
          onChangeText={(title) => update({ title })}
        />
        <SheetField
          label={t("guide.settings.resourceDescription")}
          value={resource.description}
          multiline
          maxLength={SPACE_GUIDE_RESOURCE_DESCRIPTION_MAX_LENGTH}
          onChangeText={(description) => update({ description })}
        />
        <Box gap={1}>
          <FieldLabel
            label={t("guide.settings.resourceImage")}
            description={t("guide.settings.resourceImageHint")}
          />
          <Box px={1}>
            <SpaceImageField
              currentUrl={
                resource.image ? space.guideResourceUrl(resource.image) : null
              }
              draft={
                resource.file
                  ? {
                      uri: resource.file.uri,
                      mime: resource.file.mime,
                      remove: false,
                    }
                  : EMPTY_IMAGE_DRAFT
              }
              onChange={(draft) =>
                update(
                  draft.remove
                    ? { file: null, image: null }
                    : draft.uri
                      ? {
                          file: {
                            uri: draft.uri,
                            mime: draft.mime ?? "image/jpeg",
                          },
                        }
                      : { file: null },
                )
              }
              aspectRatio={RESOURCE_IMAGE_ASPECT}
              fallbackColor={space.bannerColor}
            />
          </Box>
        </Box>
      </PageFrame>
    );
  },
);

const AuthorPickerPage = observer(
  ({
    space,
    selected,
    onSelect,
  }: {
    space: Space;
    selected: string | null;
    onSelect: (authorId: string) => void;
  }) => {
    const page = useSheetPage();
    return (
      <SheetPage>
        <SheetSections>
          <SheetSection>
            {guideWelcomeAuthors(space).map((member) => (
              <SheetRow
                key={member.userId}
                label={member.displayName}
                start={
                  <UserAvatar user={member.user} member={member} size={24} />
                }
                selectionRole="radio"
                checked={selected === member.userId}
                onPress={() => {
                  onSelect(member.userId);
                  page.pop();
                }}
              />
            ))}
          </SheetSection>
        </SheetSections>
      </SheetPage>
    );
  },
);

export const GuideWelcomePage = observer(
  ({
    space,
    initialAuthorId,
    initialMessage,
    onSave,
  }: {
    space: Space;
    initialAuthorId: string | null;
    initialMessage: string;
    onSave: (authorId: string | null, message: string) => void;
  }) => {
    const page = useSheetPage();
    const { t } = useTranslation("space");
    const [authorId, setAuthorId] = useState(initialAuthorId);
    const [message, setMessage] = useState(initialMessage);
    const author = authorId ? space.members.get(authorId) : null;

    return (
      <PageFrame
        complete={!!authorId && message.trim().length > 0}
        isNew
        onSave={() => onSave(authorId, message)}
      >
        <Box gap={1}>
          <FieldLabel label={t("guide.settings.welcomeAuthor")} />
          <SheetSection>
            <SheetRow
              label={author?.displayName ?? t("guide.settings.pickAuthor")}
              start={
                author ? (
                  <UserAvatar user={author.user} member={author} size={24} />
                ) : undefined
              }
              caret
              accessibilityLabel={t("guide.settings.welcomeAuthor")}
              onPress={() =>
                page.push(
                  <AuthorPickerPage
                    space={space}
                    selected={authorId}
                    onSelect={setAuthorId}
                  />,
                  {
                    key: "guide-welcome-author",
                    title: t("guide.settings.welcomeAuthor"),
                    size: "tall",
                  },
                )
              }
            />
          </SheetSection>
        </Box>
        <Box gap={1}>
          <FieldLabel
            label={t("guide.settings.welcomeMessage")}
            description={t("guide.settings.welcomeDescription", {
              mention: SPACE_GUIDE_WELCOME_MENTION,
            })}
          />
          <SheetField
            value={message}
            multiline
            maxLength={SPACE_GUIDE_WELCOME_MAX_LENGTH}
            placeholder={t("guide.settings.welcomePlaceholder", {
              mention: SPACE_GUIDE_WELCOME_MENTION,
            })}
            accessibilityLabel={t("guide.settings.welcomeMessage")}
            onChangeText={setMessage}
          />
          <Box px={1}>
            <Typography
              level="body-xs"
              textColor="muted"
              style={{ textAlign: "right" }}
            >
              {message.length}/{SPACE_GUIDE_WELCOME_MAX_LENGTH}
            </Typography>
          </Box>
        </Box>
      </PageFrame>
    );
  },
);
