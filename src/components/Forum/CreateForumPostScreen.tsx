import { Button } from "@components/Button";
import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { ForumTagPicker } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import {
  ChatHeader,
  ChatHeaderAction,
  ChatHeaderChannelIcon,
} from "@components/Chat/ChatHeader";
import { KeyboardComposer } from "@components/Keyboard";
import { Screen } from "@components/Screen/Screen";
import { useForum } from "@hooks/useForum";
import { useOpenThread } from "@hooks/useOpenThread";
import { useAppNavigation } from "@hooks/useAppNavigation";
import { useAppStore } from "@hooks/useStores";
import { formatRestError, getMessageAuthorColor } from "@mutualzz/client";
import { FORUM_POST_MAX_TAGS } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Expression } from "@stores/objects/Expression";
import type { QueuedMessageAttachment } from "@stores/objects/QueuedMessage";
import { useMutation } from "@tanstack/react-query";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { canPreviewImage, withJxlType } from "@utils/jxl";
import { unifiedToEmoji } from "@utils/emojis/unified";
import {
  findCustomEmojiByLabel,
  getCustomEmojiLabel,
} from "@utils/expressions";
import { sortedForumTags } from "@utils/forums";
import { expandCustomEmojiShortcodes } from "@utils/markdown/composerQueries";
import { replaceRange } from "@utils/markdown/textUtils";
import * as ImagePicker from "expo-image-picker";
import { observer } from "mobx-react-lite";
import {
  ChatCircleIcon,
  FileIcon,
  ImageIcon,
  SmileyIcon,
  XIcon,
} from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Keyboard, ScrollView, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MAX_ATTACHMENTS = 10;
const MAX_FILE_SIZE = 100 * 1024 * 1024;
const POST_TITLE_MAX_LENGTH = 100;
const POST_CONTENT_MAX_LENGTH = 4000;
const ASSET_PREVIEW_SIZE = 64;
const MESSAGE_MIN_HEIGHT = 120;
const ROUND_BUTTON_SIZE = 48;

interface Props {
  forumId: string;
}

export const CreateForumPostScreen = observer(({ forumId }: Props) => {
  const app = useAppStore();
  const forum = app.channels.get(forumId);
  if (!forum) return null;
  return <CreateForumPostForm forum={forum} />;
});

const CreateForumPostForm = observer(({ forum }: { forum: Channel }) => {
  const app = useAppStore();
  const router = useAppNavigation();
  const insets = useSafeAreaInsets();
  const { t: tCommon } = useTranslation("common");
  const openThread = useOpenThread();
  const openPicker = useExpressionPickerPage();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { data: forumData } = useForum(forum.id);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<QueuedMessageAttachment[]>([]);

  const me = forum.space?.members.me;
  const canManage = !!me?.canManageThreads(forum);
  const canAttach = !!me?.hasAnyPermission(["AttachFiles"], forum);
  const tags = sortedForumTags(forumData?.tags);
  const needsTag = forum.requiresTag && tags.length > 0;
  const spaceIds = app.spaces.all.map((space) => space.id);
  const canSubmit =
    name.trim().length > 0 &&
    (content.trim().length > 0 || attachments.length > 0) &&
    (!needsTag || tagIds.length > 0);

  const { mutate: create, isPending } = useMutation({
    mutationKey: ["create-forum-post", forum.id],
    mutationFn: () =>
      app.channels.createForumPost(forum.id, {
        name: name.trim(),
        content: expandCustomEmojiShortcodes(content.trim(), (label) =>
          findCustomEmojiByLabel(
            app.expressions.all,
            label,
            app.account?.id ?? "",
            me ?? null,
            forum,
            spaceIds,
          ),
        ),
        appliedTagIds: tagIds,
        attachments,
      }),
    onSuccess: async (post) => {
      close();
      void openThread(post.id);
    },
    onError: (error) =>
      app.toasts.error(formatRestError(error, t("forum.postFailed"))),
  });

  const close = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace(`/spaces/channel/${forum.id}`);
  };

  const pickMedia = async () => {
    if (attachments.length >= MAX_ATTACHMENTS) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsMultipleSelection: true,
      quality: 1,
    });
    if (result.canceled) return;
    setAttachments((previous) =>
      [
        ...previous,
        ...result.assets
          .filter((asset) => (asset.fileSize ?? 0) <= MAX_FILE_SIZE)
          .map((asset) => {
            const isVideo = asset.type === "video";
            const name =
              asset.fileName ?? `attachment.${isVideo ? "mp4" : "jpg"}`;
            return {
              uri: asset.uri,
              type: withJxlType(
                asset.mimeType ?? (isVideo ? "video/mp4" : "image/jpeg"),
                name,
              ),
              name,
              size: asset.fileSize ?? undefined,
              spoiler: false,
            };
          }),
      ].slice(0, MAX_ATTACHMENTS),
    );
  };

  const insertIntoContent = (insert: string) => {
    const insertStart = Math.min(selection.start, content.length);
    const replaced = replaceRange(content, insertStart, selection.end, insert);
    const caret = insertStart + insert.length;
    setContent(replaced.text.slice(0, POST_CONTENT_MAX_LENGTH));
    setSelection({ start: caret, end: caret });
  };

  const handleSelectEmoji = (emoji: PickerEmoji, skinTone: SkinTone) => {
    const unified =
      (skinTone && emoji.skinVariations?.[skinTone]?.unified) || emoji.unified;
    insertIntoContent(unifiedToEmoji(unified));
  };

  const handleSelectCustomEmoji = (expression: Expression) => {
    const label = getCustomEmojiLabel(
      app.expressions.all,
      expression,
      app.account?.id ?? "",
      me ?? null,
      forum,
      spaceIds,
    );
    insertIntoContent(`:${label}:`);
  };

  const showPicker = () => {
    Keyboard.dismiss();
    openPicker(
      `forum-post-${forum.id}`,
      {
        onSelectEmoji: handleSelectEmoji,
        onSelectCustomEmoji: handleSelectCustomEmoji,
        onSelectGif: () => undefined,
        onSelectSticker: () => undefined,
      },
      "emoji",
      { emojiOnly: true },
    );
  };

  const roundButtonStyle = {
    width: ROUND_BUTTON_SIZE,
    height: ROUND_BUTTON_SIZE,
    borderRadius: ROUND_BUTTON_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: formatColor(theme.colors.neutral, {
      alpha: 16,
      format: "hexa",
    }),
  } as const;

  const toolbar = (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      px={3}
      pt={2}
      style={{
        paddingBottom: Math.max(insets.bottom, ROUND_BUTTON_SIZE / 4),
        borderTopWidth: 1,
        borderTopColor: formatColor(theme.typography.colors.muted, {
          alpha: 20,
          format: "hexa",
        }),
      }}
    >
      <Box flexDirection="row" gap={2}>
        {canAttach ? (
          <IconButton
            disabled={attachments.length >= MAX_ATTACHMENTS}
            onPress={() => void pickMedia()}
            accessibilityLabel={t("forum.attachFiles")}
            style={roundButtonStyle}
          >
            <ImageIcon size={24} weight="fill" />
          </IconButton>
        ) : null}
        <IconButton
          onPress={showPicker}
          accessibilityLabel={t("composer.openEmojiPicker")}
          style={roundButtonStyle}
        >
          <SmileyIcon size={24} weight="fill" />
        </IconButton>
      </Box>
      <Button
        size="lg"
        disabled={!canSubmit || isPending}
        startDecorator={<ChatCircleIcon size={20} weight="fill" />}
        onPress={() => create()}
      >
        {t("forum.post")}
      </Button>
    </Box>
  );

  const authorColor = getMessageAuthorColor({
    showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
    primaryTextColor: theme.typography.colors.primary,
    roleColor: me?.highestRole?.color,
    accentColor: app.account?.accentColor,
  });

  return (
    <Screen
      style={{
        flex: 1,
        flexDirection: "column",
        borderTopWidth: 0,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
      }}
    >
      <ChatHeader
        leading={
          <ChatHeaderAction
            label={tCommon("close")}
            onPress={close}
            icon={<XIcon weight="bold" />}
          />
        }
        icon={<ChatHeaderChannelIcon channel={forum} />}
        title={t("forum.newPost")}
        subtitle={
          <Typography level="body-xs" textColor="muted" numberOfLines={1}>
            {markdownToPlainText(forum.name)}
          </Typography>
        }
      />
      <KeyboardComposer footer={toolbar}>
        <ScrollView
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <Box gap={4} p={4}>
            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={POST_TITLE_MAX_LENGTH}
              autoFocus
              placeholder={t("forum.postTitle")}
              placeholderTextColor={theme.typography.colors.muted}
              accessibilityLabel={t("forum.postTitle")}
              returnKeyType="next"
              style={{
                color: theme.typography.colors.primary,
                fontSize: 28,
                fontWeight: "700",
              }}
            />
            <Box flexDirection="row" gap={3}>
              <UserAvatar user={app.account} member={me} size="lg" />
              <Box flex={1} minWidth={0}>
                <Box flexDirection="row" alignItems="baseline" gap={1.5}>
                  <Box flexShrink={1} minWidth={0}>
                    <Typography
                      level="body-md"
                      weight={600}
                      numberOfLines={1}
                      style={{ color: String(authorColor) }}
                    >
                      {me?.displayName ?? app.account?.displayName ?? ""}
                    </Typography>
                  </Box>
                  <Typography
                    level="body-sm"
                    textColor="secondary"
                    numberOfLines={1}
                  >
                    {t("forum.postingTo", {
                      channel: `#${markdownToPlainText(forum.name)}`,
                    })}
                  </Typography>
                </Box>
                <MarkdownInput
                  variant="plain"
                  channelId={forum.id}
                  value={content}
                  onChange={(value) => setContent(value)}
                  selection={selection}
                  onChangeSelection={setSelection}
                  placeholder={t("forum.postMessagePlaceholder")}
                  paddingLeft={0}
                  paddingRight={0}
                  paddingTop={4}
                  paddingBottom={4}
                  style={{
                    minHeight: MESSAGE_MIN_HEIGHT,
                    backgroundColor: "transparent",
                    borderWidth: 0,
                  }}
                />
              </Box>
            </Box>
            {attachments.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <Box flexDirection="row" gap={2.5}>
                  {attachments.map((attachment, index) => (
                    <Box
                      key={`${attachment.name}-${index}`}
                      style={{ position: "relative" }}
                    >
                      {canPreviewImage(attachment.type) ? (
                        <Image
                          source={{ uri: attachment.uri }}
                          style={{
                            width: ASSET_PREVIEW_SIZE,
                            height: ASSET_PREVIEW_SIZE,
                            borderRadius: 8,
                          }}
                        />
                      ) : (
                        <Paper
                          variant="elevation"
                          elevation={1}
                          flexDirection="row"
                          alignItems="center"
                          gap={1.5}
                          p={2}
                          style={{ borderRadius: 8 }}
                        >
                          <FileIcon size={16} color={theme.colors.info} />
                          <Typography level="body-xs" numberOfLines={1}>
                            {attachment.name}
                          </Typography>
                        </Paper>
                      )}
                      <IconButton
                        variant="solid"
                        color="danger"
                        padding={2}
                        accessibilityLabel={t("forum.removeFile")}
                        onPress={() =>
                          setAttachments((previous) =>
                            previous.filter(
                              (_attachment, attachmentIndex) =>
                                attachmentIndex !== index,
                            ),
                          )
                        }
                        style={{ position: "absolute", top: -4, right: -4 }}
                      >
                        <XIcon size={10} />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              </ScrollView>
            ) : null}
            {tags.length > 0 ? (
              <Box gap={1.5}>
                <Typography level="body-xs" weight={600} textColor="secondary">
                  {needsTag ? t("forum.tagsRequired") : t("forum.tags")}
                </Typography>
                <ForumTagPicker
                  tags={tags}
                  value={tagIds}
                  onChange={setTagIds}
                  canUseModerated={canManage}
                  max={FORUM_POST_MAX_TAGS}
                />
              </Box>
            ) : null}
          </Box>
        </ScrollView>
      </KeyboardComposer>
    </Screen>
  );
});

export function useCreateForumPost() {
  const { navigate } = useAppNavigation();

  return useCallback(
    (forum: Channel) => {
      Keyboard.dismiss();
      navigate(`/spaces/forum/${forum.id}/new`);
    },
    [navigate],
  );
}
