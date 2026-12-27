import { Button } from "@components/Button";
import { DateTimeField } from "@components/DateTimeField";
import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { IconButton } from "@components/IconButton";
import { formatScheduleTime } from "@components/Inbox/InboxParts";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { Paper } from "@components/Paper";
import { SheetPage } from "@components/Sheet/SheetPage";
import { UserAvatar } from "@components/User/UserAvatar";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { PickedPostAsset } from "@stores/Post.store";
import type { Expression } from "@stores/objects/Expression";
import { useScaledFeedPreviewSizes } from "@utils/accessibilityLayout";
import { canPreviewImage, withJxlType } from "@utils/jxl";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import {
  findCustomEmojiByLabel,
  getCustomEmojiLabel,
} from "@utils/expressions";
import type { GifResult } from "@utils/gifs";
import { resolveGifSendUrl } from "@utils/gifs";
import { expandCustomEmojiShortcodes } from "@utils/markdown/composerQueries";
import { replaceRange } from "@utils/markdown/textUtils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatBytes } from "@utils/attachments";
import {
  formatResetTime,
  UPLOAD_QUOTA_QUERY_KEY,
  useUploadQuota,
} from "@hooks/useUploadQuota";
import * as ImagePicker from "expo-image-picker";
import { makeAutoObservable, observable } from "mobx";
import { observer } from "mobx-react-lite";
import {
  CalendarIcon,
  CalendarPlusIcon,
  WarningCircleIcon,
  FileIcon,
  ImageIcon,
  SmileyIcon,
  XIcon,
} from "phosphor-react-native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Keyboard, ScrollView } from "react-native";

const MAX_STICKERS = 3;
const MAX_FILES = 10;
const MAX_FILE_SIZE = 100 * 1024 * 1024;
const DEFAULT_SCHEDULE_OFFSET_MS = 60 * 60_000;

export class PostDraft {
  content = "";
  assets: PickedPostAsset[] = [];
  stickers: Expression[] = [];
  showScheduler = false;
  scheduledFor: Date | null = null;
  markNsfw = false;

  constructor() {
    makeAutoObservable(this, {
      assets: observable.ref,
      stickers: observable.ref,
      scheduledFor: observable.ref,
    });
  }

  setContent(content: string) {
    this.content = content;
  }

  appendText(text: string) {
    const needsSpace = this.content.length > 0 && !/\s$/.test(this.content);
    this.content = `${this.content}${needsSpace ? " " : ""}${text}`;
  }

  addAssets(assets: PickedPostAsset[]) {
    this.assets = [...this.assets, ...assets].slice(0, MAX_FILES);
  }

  removeAsset(index: number) {
    this.assets = this.assets.filter((_, assetIndex) => assetIndex !== index);
  }

  addSticker(sticker: Expression) {
    if (this.stickers.some((picked) => picked.id === sticker.id)) return;
    if (this.stickers.length >= MAX_STICKERS) return;
    this.stickers = [...this.stickers, sticker];
  }

  removeSticker(stickerId: string) {
    this.stickers = this.stickers.filter((picked) => picked.id !== stickerId);
  }

  toggleScheduler() {
    this.showScheduler = !this.showScheduler;
  }

  setScheduledFor(date: Date | null) {
    this.scheduledFor = date;
  }

  toggleNsfw() {
    this.markNsfw = !this.markNsfw;
  }

  reset() {
    this.content = "";
    this.assets = [];
    this.stickers = [];
    this.showScheduler = false;
    this.scheduledFor = null;
    this.markNsfw = false;
  }
}

interface Props {
  draft: PostDraft;
  onPosted: () => void;
  onViewScheduled: () => void;
}

const CreatePostPage = observer(
  ({ draft, onPosted, onViewScheduled }: Props) => {
    const feedSizes = useScaledFeedPreviewSizes();
    const app = useAppStore();
    const page = useSheetPage();
    const openPicker = useExpressionPickerPage();
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const [selection, setSelection] = useState({ start: 0, end: 0 });
    const [scheduleFallback] = useState(
      () => new Date(Date.now() + DEFAULT_SCHEDULE_OFFSET_MS),
    );

    const queryClient = useQueryClient();
    const selectedUploadBytes = draft.assets.reduce(
      (total, asset) => total + (asset.size ?? 0),
      0,
    );
    const { data: uploadQuota } = useUploadQuota(null, draft.assets.length > 0);
    const isOverUploadQuota =
      !!uploadQuota &&
      !uploadQuota.exempt &&
      selectedUploadBytes > uploadQuota.remaining;

    const { mutate: submit, isPending } = useMutation({
      mutationFn: () =>
        app.posts.createPost(
          expandCustomEmojiShortcodes(draft.content.trim(), (name) =>
            findCustomEmojiByLabel(
              app.expressions.all,
              name,
              app.account?.id ?? "",
              null,
              null,
              app.spaces.all.map((space) => space.id),
            ),
          ),
          draft.assets.length > 0 ? draft.assets : undefined,
          draft.scheduledFor ?? undefined,
          draft.stickers.length > 0
            ? draft.stickers.map((sticker) => sticker.id)
            : undefined,
          draft.markNsfw && !!app.settings?.nsfwEnabled,
        ),
      onSuccess: () => {
        if (draft.assets.length > 0)
          void queryClient.invalidateQueries({
            queryKey: UPLOAD_QUOTA_QUERY_KEY,
          });
        draft.reset();
        onPosted();
        void page.close();
      },
    });

    const pickMedia = async () => {
      if (draft.assets.length >= MAX_FILES) return;

      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (result.canceled) return;

      draft.addAssets(
        result.assets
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
            };
          }),
      );
    };

    const insertIntoContent = (insert: string) => {
      const content = draft.content;
      const insertStart = Math.min(selection.start, content.length);
      const replaced = replaceRange(
        content,
        insertStart,
        selection.end,
        insert,
      );
      const caret = insertStart + insert.length;
      draft.setContent(replaced.text);
      setSelection({ start: caret, end: caret });
    };

    const handleSelectEmoji = (emoji: PickerEmoji, skinTone: SkinTone) => {
      const unified =
        (skinTone && emoji.skinVariations?.[skinTone]?.unified) ||
        emoji.unified;
      insertIntoContent(unifiedToEmoji(unified));
    };

    const handleSelectCustomEmoji = (expression: Expression) => {
      const label = getCustomEmojiLabel(
        app.expressions.all,
        expression,
        app.account?.id ?? "",
        null,
        null,
        app.spaces.all.map((space) => space.id),
      );
      insertIntoContent(`:${label}:`);
    };

    const showPicker = () => {
      Keyboard.dismiss();
      openPicker(
        "create-post",
        {
          onSelectEmoji: handleSelectEmoji,
          onSelectCustomEmoji: handleSelectCustomEmoji,
          onSelectSticker: (sticker) => draft.addSticker(sticker),
          onSelectGif: (gif: GifResult) =>
            draft.appendText(resolveGifSendUrl(gif)),
        },
        "stickers",
      );
    };

    const viewScheduled = async () => {
      await page.close();
      onViewScheduled();
    };

    const scheduledFor = draft.scheduledFor;
    const canSubmit =
      (draft.content.trim().length > 0 ||
        draft.assets.length > 0 ||
        draft.stickers.length > 0) &&
      (!scheduledFor || scheduledFor.getTime() > Date.now());

    const toolbar = (
      <Box
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 8,
          borderTopWidth: 1,
          borderTopColor: formatColor(theme.typography.colors.muted, {
            alpha: 20,
            format: "hexa",
          }),
        }}
      >
        <Box style={{ flexDirection: "row", gap: 4 }}>
          <IconButton
            variant="plain"
            padding={6}
            disabled={draft.assets.length >= MAX_FILES}
            onPress={() => void pickMedia()}
            accessibilityLabel={t("feed.composer.addMedia")}
          >
            <ImageIcon size={22} />
          </IconButton>
          <IconButton
            variant="plain"
            padding={6}
            onPress={showPicker}
            accessibilityLabel={t("feed.composer.addEmojiOrSticker")}
          >
            <SmileyIcon size={22} />
          </IconButton>
          <IconButton
            variant="plain"
            padding={6}
            onPress={() => draft.toggleScheduler()}
            accessibilityLabel={t("feed.composer.schedulePost")}
          >
            <CalendarPlusIcon
              size={22}
              weight={draft.showScheduler ? "fill" : "regular"}
            />
          </IconButton>
          <IconButton
            variant="plain"
            padding={6}
            onPress={() => void viewScheduled()}
            accessibilityLabel={t("feed.composer.viewScheduled")}
          >
            <CalendarIcon size={22} />
          </IconButton>
          {app.settings?.nsfwEnabled ? (
            <IconButton
              variant="plain"
              padding={6}
              color={draft.markNsfw ? "danger" : undefined}
              onPress={() => draft.toggleNsfw()}
              accessibilityLabel={
                draft.markNsfw
                  ? t("feed.composer.markedNsfw")
                  : t("feed.composer.markNsfw")
              }
              accessibilityState={{ selected: draft.markNsfw }}
            >
              <WarningCircleIcon
                size={22}
                weight={draft.markNsfw ? "fill" : "regular"}
              />
            </IconButton>
          ) : null}
        </Box>

        <Button
          disabled={!canSubmit || isPending || isOverUploadQuota}
          color="success"
          size="sm"
          onPress={() => submit()}
        >
          {scheduledFor ? t("feed.composer.schedule") : t("feed.composer.post")}
        </Button>
      </Box>
    );

    return (
      <SheetPage footer={toolbar}>
        <Box style={{ gap: 12, paddingBottom: 12 }}>
          {draft.stickers.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <Box style={{ flexDirection: "row", gap: 8 }}>
                {draft.stickers.map((sticker) => (
                  <Box key={sticker.id} style={{ position: "relative" }}>
                    <Image
                      source={{ uri: sticker.url }}
                      style={{
                        width: feedSizes.sticker,
                        height: feedSizes.sticker,
                      }}
                      resizeMode="contain"
                    />
                    <IconButton
                      variant="plain"
                      padding={2}
                      onPress={() => draft.removeSticker(sticker.id)}
                      style={{ position: "absolute", top: -4, right: -4 }}
                    >
                      <XIcon size={14} />
                    </IconButton>
                  </Box>
                ))}
              </Box>
            </ScrollView>
          )}

          <Box
            style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}
          >
            <UserAvatar user={app.account} size="md" />
            <Box style={{ flex: 1, minWidth: 0 }}>
              <MarkdownInput
                value={draft.content}
                onChange={(content) => draft.setContent(content)}
                selection={selection}
                onChangeSelection={setSelection}
                placeholder={t("feed.composer.placeholder")}
                paddingLeft={14}
                paddingRight={14}
                paddingTop={12}
                paddingBottom={12}
                style={{ minHeight: feedSizes.composerMinHeight }}
              />
            </Box>
          </Box>

          {draft.assets.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <Box style={{ flexDirection: "row", gap: 10 }}>
                {draft.assets.map((asset, index) => (
                  <Box
                    key={`${asset.name}-${index}`}
                    style={{ position: "relative" }}
                  >
                    {canPreviewImage(asset.type) ? (
                      <Image
                        source={{ uri: asset.uri }}
                        style={{
                          width: feedSizes.asset,
                          height: feedSizes.asset,
                          borderRadius: 8,
                        }}
                      />
                    ) : (
                      <Paper
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          padding: 8,
                          borderRadius: 8,
                          maxWidth: feedSizes.assetMaxWidth,
                        }}
                        elevation={1}
                      >
                        <FileIcon size={16} color={theme.colors.info} />
                        <Box style={{ flex: 1, minWidth: 0 }}>
                          <Typography level="body-xs" truncate="single">
                            {asset.name}
                          </Typography>
                        </Box>
                      </Paper>
                    )}
                    <IconButton
                      variant="solid"
                      color="danger"
                      padding={2}
                      onPress={() => draft.removeAsset(index)}
                      style={{ position: "absolute", top: -4, right: -4 }}
                    >
                      <XIcon size={10} />
                    </IconButton>
                  </Box>
                ))}
              </Box>
            </ScrollView>
          )}

          {draft.assets.length > 0 && uploadQuota && !uploadQuota.exempt && (
            <Typography
              level="body-xs"
              textColor={isOverUploadQuota ? undefined : "muted"}
              style={
                isOverUploadQuota ? { color: theme.colors.danger } : undefined
              }
            >
              {isOverUploadQuota
                ? t("composer.uploadQuotaOver", {
                    remaining: formatBytes(uploadQuota.remaining),
                    time: formatResetTime(uploadQuota.resetsAt),
                  })
                : t("composer.uploadQuotaLeft", {
                    remaining: formatBytes(uploadQuota.remaining),
                    limit: formatBytes(uploadQuota.limit),
                  })}
            </Typography>
          )}

          {draft.showScheduler && (
            <Box style={{ gap: 8 }}>
              <DateTimeField
                value={scheduledFor ?? scheduleFallback}
                text={
                  scheduledFor
                    ? formatScheduleTime(scheduledFor)
                    : t("feed.composer.pickDateTime")
                }
                onChange={(date) => draft.setScheduledFor(date)}
                min={new Date()}
              />
              {scheduledFor && (
                <Button
                  variant="plain"
                  size="sm"
                  onPress={() => draft.setScheduledFor(null)}
                >
                  {t("feed.composer.clearSchedule")}
                </Button>
              )}
            </Box>
          )}
        </Box>
      </SheetPage>
    );
  },
);

export function useCreatePostSheet() {
  const { show } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (draft: PostDraft, handlers: Omit<Props, "draft">) =>
      show(<CreatePostPage draft={draft} {...handlers} />, {
        key: "create-post",
        title: t("feed.header.createPostSheetTitle"),
      }),
    [show, t],
  );
}
