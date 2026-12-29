import { missingAuthorKey } from "@utils/missingAuthor";
import { useLatestRef } from "@hooks/useLatestRef";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { useExpressionPickerSheet } from "@components/Expression/ExpressionPicker";
import { TimestampPickerPage } from "@components/Expression/TimestampPickerPage";
import { CommandAutocomplete } from "@components/Commands/CommandAutocomplete";
import { useOpenCommand } from "@components/Commands/CommandPage";
import {
  listPickable,
  matchesName,
  type PickedCommand,
} from "@components/Commands/pickedCommand";
import { useChannelCommands } from "@components/Commands/useChannelCommands";
import { IconButton } from "@components/IconButton";
import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import { Paper } from "@components/Paper";
import { CHAT_COMPOSER_NATIVE_ID } from "@contexts/ChatKeyboard.context";
import {
  CheckIcon,
  EyeSlashIcon,
  FileIcon,
  ImagesIcon,
  CalendarPlusIcon,
  ChatsCircleIcon,
  ClockIcon,
  FileArrowUpIcon,
  PaperPlaneTiltIcon,
  PlusIcon,
  PencilSimpleIcon,
  PlayIcon,
  SmileyIcon,
  TextAaIcon,
  XIcon,
} from "phosphor-react-native";
import {
  timedOutUntilIn,
  verificationBlockIn,
} from "@components/Message/TimeoutNotice";
import { useAppStore } from "@hooks/useStores";
import { useComposerSafePadding } from "@hooks/useKeyboardOffset";
import {
  Box,
  scaledLayoutSize,
  Typography,
  useFontScale,
  useTheme,
} from "@mutualzz/ui-native";
import {
  useScaledComposerPanelMaxHeight,
  useScaledFeedPreviewSizes,
} from "@utils/accessibilityLayout";
import type { Channel } from "@stores/objects/Channel";
import type { Message } from "@stores/objects/Message";
import type { Expression } from "@stores/objects/Expression";
import type { GifResult } from "@utils/gifs";
import { resolveGifSendUrl } from "@utils/gifs";
import {
  formatRestError,
  getRetryAfterSeconds,
  isAutoModBlockError,
} from "@mutualzz/client";
import { expandCustomEmojiShortcodes } from "@utils/markdown/composerQueries";
import {
  findCustomEmojiByLabel,
  getCustomEmojiLabel,
} from "@utils/expressions";
import {
  entitiesToRawMarkdown,
  rawMarkdownToFriendly,
  shiftEntitiesForEdit,
  type MentionEntity,
} from "@utils/markdown/mentionEntities";
import type { MessageDraft } from "@stores/Draft.store";
import { File as FileSystemFile } from "expo-file-system";
import { formatTimestampLabel } from "@utils/formatTimestamp";
import { resolveRawPillLabel } from "@utils/markdown/appLinkLabels";
import { replaceRange } from "@utils/markdown/textUtils";
import type { Selection } from "@utils/markdown/types";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { Snowflake } from "@mutualzz/client";
import { createSystemMessage } from "@utils/index";
import { messageFlags } from "@mutualzz/bitfield";
import {
  HttpException,
  HttpStatusCode,
  ChannelType,
  GatewayOpcodes,
  MessageType,
} from "@mutualzz/types";
import { useCreateThreadPage } from "@components/Thread/CreateThreadPage";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { Image, Keyboard, Pressable, type View, Platform } from "react-native";
import { recordSendFlight } from "@utils/sendFlight";
import {
  schedulePresetLabel,
  usePickTimePage,
  type PickTimeOptions,
} from "@components/Inbox/PickTimePage";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import {
  MESSAGE_SCHEDULE_PRESETS,
  resolveMessageSchedulePreset,
} from "@mutualzz/client";
import { createScheduledMessage } from "@utils/createScheduledMessage";
import dayjs from "dayjs";
import { useQueryClient } from "@tanstack/react-query";
import {
  formatBytes,
  MAX_ATTACHMENT_SIZE,
  resolvePickedAttachmentName,
} from "@utils/attachments";
import {
  formatResetTime,
  UPLOAD_QUOTA_QUERY_KEY,
  useUploadQuota,
} from "@hooks/useUploadQuota";
import { canPreviewImage, withJxlType } from "@utils/jxl";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";

const MAX_STICKERS = 3;
const MAX_ATTACHMENTS = 10;
const ACCEPTED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/jxl",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "application/pdf",
  "text/plain",
];
const ACCEPTED_FILE_TYPE_SET = new Set(ACCEPTED_FILE_TYPES);
const PICKER_FILE_TYPES =
  Platform.OS === "android"
    ? [...ACCEPTED_FILE_TYPES, "application/octet-stream"]
    : ACCEPTED_FILE_TYPES;
const COMMAND_SEARCH = /^\/([^\s/]*(?: [^\s/]+){0,2})( ?)$/;

interface PickedAttachment {
  uri: string;
  type: string;
  name: string;
  size?: number;
  spoiler?: boolean;
}

function attachmentFileExists(attachment: PickedAttachment) {
  try {
    return new FileSystemFile(attachment.uri).exists;
  } catch {
    return false;
  }
}

interface Props {
  channel: Channel;
  active?: boolean;
}

interface UploadSourcePageProps {
  onPickPhotos: () => void;
  onPickFiles: () => void;
}

const UploadSourcePage = ({
  onPickPhotos,
  onPickFiles,
}: UploadSourcePageProps) => {
  const { t } = useTranslation("chat");
  const page = useSheetPage();

  const pick = async (picker: () => void) => {
    await page.close();
    picker();
  };

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          <SheetRow
            label={t("scheduledMessages.uploadPhotos")}
            icon={ImagesIcon}
            onPress={() => void pick(onPickPhotos)}
          />
          <SheetRow
            label={t("scheduledMessages.uploadFiles")}
            icon={FileIcon}
            onPress={() => void pick(onPickFiles)}
          />
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

interface ComposerPlusPageProps extends UploadSourcePageProps {
  canAttachFiles: boolean;
  scheduleOptions: () => PickTimeOptions;
  onInsertTimestamp: (raw: string) => void;
  threadParent?: Channel;
}

const ComposerPlusPage = ({
  canAttachFiles,
  onPickPhotos,
  onPickFiles,
  scheduleOptions,
  onInsertTimestamp,
  threadParent,
}: ComposerPlusPageProps) => {
  const { t } = useTranslation("chat");
  const page = useSheetPage();
  const openPickTime = usePickTimePage();
  const openCreateThread = useCreateThreadPage();

  const openUploadSources = () =>
    page.push(
      <UploadSourcePage
        onPickPhotos={onPickPhotos}
        onPickFiles={onPickFiles}
      />,
      {
        key: "composer-upload-sources",
        title: t("scheduledMessages.uploadFile"),
      },
    );

  return (
    <SheetPage>
      <SheetSections>
        <SheetSection>
          {canAttachFiles ? (
            <SheetRow
              label={t("scheduledMessages.uploadFile")}
              icon={FileArrowUpIcon}
              caret
              onPress={openUploadSources}
            />
          ) : null}
          {threadParent ? (
            <SheetRow
              label={t("threads.create")}
              icon={ChatsCircleIcon}
              caret
              onPress={() => openCreateThread(threadParent)}
            />
          ) : null}
          <SheetRow
            label={t("scheduledMessages.menuTitle")}
            icon={CalendarPlusIcon}
            caret
            onPress={() => openPickTime(scheduleOptions())}
          />
          <SheetRow
            label={t("composer.timestampPicker")}
            icon={ClockIcon}
            caret
            onPress={() =>
              page.push(<TimestampPickerPage onInsert={onInsertTimestamp} />, {
                key: "composer-timestamp-picker",
                title: t("composer.timestampPicker"),
              })
            }
          />
        </SheetSection>
      </SheetSections>
    </SheetPage>
  );
};

export const MessageInput = observer(({ channel, active = true }: Props) => {
  const app = useAppStore();
  const { t, i18n } = useTranslation("chat");
  const { theme } = useTheme();
  const fontScale = useFontScale();
  const composerMaxHeight = useScaledComposerPanelMaxHeight();
  const feedSizes = useScaledFeedPreviewSizes();
  const composerBottomPadding = useComposerSafePadding();
  const [content, setContent] = useState("");
  const [entities, setEntities] = useState<MentionEntity[]>([]);
  const [selection, setSelection] = useState<Selection>({ start: 0, end: 0 });
  const [formattingToolbarOpen, setFormattingToolbarOpen] = useState(false);
  const [stickers, setStickers] = useState<Expression[]>([]);
  const [attachments, setAttachments] = useState<PickedAttachment[]>([]);
  const [saving, setSaving] = useState(false);
  const openExpressionPickerSheet = useExpressionPickerSheet();
  const [pendingScheduleTime, setPendingScheduleTime] = useState<Date | null>(
    null,
  );
  const { open: openSheetPage } = useSheet();
  const openPickTime = usePickTimePage();

  useEffect(() => {
    setPendingScheduleTime(null);
  }, [channel.id]);
  const typingCooldownRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const composerRowRef = useRef<View>(null);

  const editingMessage =
    channel.messages.all.find((message) => message.editing) ?? null;

  const editingMessageId = editingMessage?.id;

  const channelReply =
    app.replyingTo?.channelId === channel.id ? app.replyingTo : null;

  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidHide", () =>
      setFormattingToolbarOpen(false),
    );
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    setFormattingToolbarOpen(false);
  }, [editingMessageId]);

  const draftLoadedRef = useRef(false);
  const draftStateRef = useLatestRef({
    content,
    entities,
    stickers,
    attachments,
    editing: !!editingMessage,
  });

  const persistDraft = (accountId: string, channelId: string) => {
    const current = draftStateRef.current;
    if (current.editing) return;

    app.drafts.saveMessageDraft(accountId, channelId, {
      content: current.content,
      entities: current.entities,
      stickerIds: current.stickers.map((sticker) => sticker.id),
      attachments: current.attachments,
    });
  };

  const applyDraft = async (
    draft: MessageDraft | undefined,
    isCancelled: () => boolean = () => false,
  ) => {
    const draftStickers = await Promise.all(
      (draft?.stickerIds ?? []).map((stickerId) =>
        app.expressions.resolve(stickerId).catch(() => undefined),
      ),
    );
    if (isCancelled()) return;

    const draftContent = draft?.content ?? "";
    setContent(draftContent);
    setEntities(draft?.entities ?? []);
    setSelection({ start: draftContent.length, end: draftContent.length });
    setStickers(
      draftStickers.filter((sticker): sticker is Expression => !!sticker),
    );
    setAttachments((draft?.attachments ?? []).filter(attachmentFileExists));
  };

  const restoreDraft = () => {
    const accountId = app.account?.id;
    void applyDraft(
      accountId ? app.drafts.getMessageDraft(accountId, channel.id) : undefined,
    );
  };

  const clearDraft = () => {
    const accountId = app.account?.id;
    if (accountId) app.drafts.deleteMessageDraft(accountId, channel.id);
  };

  const isDM =
    channel.type === ChannelType.DM || channel.type === ChannelType.GroupDM;
  const isGroupDM = channel.type === ChannelType.GroupDM;

  const relationship = isDM
    ? app.relationships.getForMe(channel.dmRecipient?.id ?? "")
    : null;

  const meId = app.account?.id;
  const iBlockedThem =
    !!relationship?.isBlocked && relationship.userId === meId;
  const theyBlockedMe =
    !!relationship?.isBlocked && relationship.userId !== meId;

  const space =
    app.spaces.get(channel.spaceId ?? "") ?? app.spaces.active ?? null;

  const denySendingMessages = isDM
    ? !!channel.dmRecipientsList.find(
        (recipient) => recipient.flags.has("System") || iBlockedThem,
      )
    : !space?.members.me?.canSendMessages(channel);

  const canAttachFiles = isDM
    ? !denySendingMessages
    : !!space?.members.me?.canAttachFiles(channel);

  const openCommand = useOpenCommand();
  const [isCommandDismissed, setIsCommandDismissed] = useState(false);
  const canUseCommands =
    !editingMessage &&
    !isDM &&
    !denySendingMessages &&
    !!space?.members.me?.canUseBotCommands(channel);
  const commandSearch =
    canUseCommands && !isCommandDismissed ? COMMAND_SEARCH.exec(content) : null;
  const commandName = commandSearch?.[1].toLowerCase();
  const hasTypedCommandName = !!commandSearch?.[2];
  const { data: channelCommands, isLoading: loadingCommands } =
    useChannelCommands(channel, !!commandSearch);

  const startsWithSlash = content.startsWith("/");

  useEffect(() => {
    if (!startsWithSlash) setIsCommandDismissed(false);
  }, [startsWithSlash]);

  const pickCommand = (picked: PickedCommand) => {
    setContent("");
    setEntities([]);
    setSelection({ start: 0, end: 0 });
    openCommand(channel, picked);
  };

  const findTypedCommands = () =>
    channelCommands?.commands.flatMap((command) => {
      const bot = channelCommands.bots.find(
        ({ id }) => id === command.applicationId,
      );
      return bot
        ? listPickable(command, bot).filter((picked) =>
            matchesName(picked, (name) => name === commandName),
          )
        : [];
    }) ?? [];

  useEffect(() => {
    if (!hasTypedCommandName || !active) return;
    const matches = findTypedCommands();
    if (matches.length === 1) pickCommand(matches[0]);
  }, [hasTypedCommandName, commandName, channelCommands, active]);

  const slowmodeApplies =
    !isDM &&
    channel.rateLimitPerUser > 0 &&
    !space?.members.me?.canBypassSlowmode(channel);
  const slowmodeEndsAt = slowmodeApplies ? channel.slowmodeEndsAt : 0;
  const [slowmodeNow, setSlowmodeNow] = useState(() => Date.now());
  const systemReducedMotion = useReducedMotion();
  const shakeOffset = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeOffset.value }],
  }));

  const shakeForSlowmode = () => {
    if (app.settings?.reducedMotion || systemReducedMotion) return;
    shakeOffset.value = withSequence(
      withTiming(-6, { duration: 50 }),
      withTiming(6, { duration: 80 }),
      withTiming(-6, { duration: 80 }),
      withTiming(6, { duration: 80 }),
      withTiming(0, { duration: 50 }),
    );
  };

  useEffect(() => {
    if (slowmodeEndsAt <= Date.now()) return;
    setSlowmodeNow(Date.now());
    const interval = setInterval(() => {
      const now = Date.now();
      setSlowmodeNow(now);
      if (now >= slowmodeEndsAt) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [slowmodeEndsAt]);

  const slowmodeRemainingSeconds = Math.max(
    0,
    Math.ceil((slowmodeEndsAt - slowmodeNow) / 1000),
  );

  const queryClient = useQueryClient();
  const selectedUploadBytes = attachments.reduce(
    (total, attachment) => total + (attachment.size ?? 0),
    0,
  );
  const { data: uploadQuota } = useUploadQuota(
    channel.id,
    attachments.length > 0 && canAttachFiles && !editingMessage,
  );
  const isOverUploadQuota =
    !!uploadQuota &&
    !uploadQuota.exempt &&
    selectedUploadBytes > uploadQuota.remaining;
  const uploadQuotaOverText = uploadQuota
    ? t("composer.uploadQuotaOver", {
        remaining: formatBytes(uploadQuota.remaining),
        time: formatResetTime(uploadQuota.resetsAt),
      })
    : "";

  const showExpressionPicker =
    !denySendingMessages &&
    (editingMessage
      ? (app.settings?.showEmojiPicker ?? true)
      : (app.settings?.showEmojiPicker ?? true) ||
        (app.settings?.showGifPicker ?? true) ||
        (app.settings?.showStickerPicker ?? true));

  const scheduledHereCount = app.scheduledMessages.forChannel(
    channel.id,
  ).length;

  const showFormattingButton =
    !denySendingMessages && (app.settings?.showMarkdownToolbar ?? true);

  useEffect(() => {
    app.setReplyingTo(null);
    channel.messages.all.forEach((msg) => msg.setEditing(false));
    setContent("");
    setEntities([]);
    setSelection({ start: 0, end: 0 });
    setStickers([]);
    setAttachments([]);

    const accountId = app.account?.id;
    const channelId = channel.id;
    draftLoadedRef.current = false;
    let cancelled = false;

    const loadDraft = async () => {
      await app.drafts.ready;
      if (cancelled) return;

      await applyDraft(
        accountId
          ? app.drafts.getMessageDraft(accountId, channelId)
          : undefined,
        () => cancelled,
      );
      if (cancelled) return;

      draftLoadedRef.current = true;
    };

    void loadDraft();

    return () => {
      cancelled = true;
      if (!accountId || !draftLoadedRef.current) return;
      persistDraft(accountId, channelId);
    };
  }, [app, channel.id]);

  useEffect(() => {
    const accountId = app.account?.id;
    if (!accountId || !draftLoadedRef.current || editingMessage) return;

    const timer = setTimeout(() => persistDraft(accountId, channel.id), 500);
    return () => clearTimeout(timer);
  }, [
    app,
    channel.id,
    content,
    entities,
    stickers,
    attachments,
    editingMessage,
  ]);

  useEffect(() => {
    if (!editingMessage) return;

    const { text, entities: parsedEntities } = rawMarkdownToFriendly(
      editingMessage.content ?? "",
      (id) => {
        const member = space?.members.get(id);
        const user = app.users.get(id);
        return member?.displayName || user?.displayName || user?.username;
      },
      (id) => space?.roles.get(id)?.name,
      (id) => app.channels.get(id)?.name ?? undefined,
      (raw) => formatTimestampLabel(raw, i18n.language),
      (url) => resolveRawPillLabel(app, url),
    );

    setContent(text);
    setEntities(parsedEntities);
    setSelection({ start: 0, end: 0 });
    setStickers([]);
  }, [editingMessage?.id, editingMessage?.editing, app.users, space]);

  const editingMessageIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (editingMessage) {
      editingMessageIdRef.current = editingMessage.id;
      return;
    }

    const previousId = editingMessageIdRef.current;
    editingMessageIdRef.current = null;

    if (previousId && !channel.messages.get(previousId)) {
      restoreDraft();
    }
  }, [editingMessage, channel.messages]);

  useEffect(() => {
    return () => {
      if (typingCooldownRef.current) {
        clearTimeout(typingCooldownRef.current);
      }
    };
  }, []);

  const triggerTyping = () => {
    if (editingMessage || denySendingMessages) return;
    if (app.settings?.sendTypingIndicators === false) return;

    if (typingCooldownRef.current) return;

    void app.gateway.send({
      op: GatewayOpcodes.TypingStart,
      d: { channelId: channel.id },
    });

    typingCooldownRef.current = setTimeout(() => {
      typingCooldownRef.current = null;
    }, 8000);
  };

  const stopTyping = () => {
    if (typingCooldownRef.current) {
      clearTimeout(typingCooldownRef.current);
    }
    typingCooldownRef.current = null;
  };

  const cancelEditing = () => {
    editingMessage?.setEditing(false);
    restoreDraft();
  };

  const insertIntoComposer = (insert: string) => {
    const rep = replaceRange(content, selection.start, selection.end, insert);
    const caret = selection.start + insert.length;
    setEntities((prev) => shiftEntitiesForEdit(prev, content, rep.text));
    setContent(rep.text);
    setSelection({ start: caret, end: caret });
    triggerTyping();
  };

  const insertTimestamp = (raw: string) => {
    const label = formatTimestampLabel(raw, i18n.language);
    const textBefore = content.slice(0, selection.start);
    const insideCodeBlock = (textBefore.split("```").length - 1) % 2 === 1;
    if (!label || insideCodeBlock) {
      insertIntoComposer(raw);
      return;
    }

    const rep = replaceRange(content, selection.start, selection.end, label);
    const caret = selection.start + label.length;
    setEntities((prev) => [
      ...shiftEntitiesForEdit(prev, content, rep.text),
      {
        start: selection.start,
        end: caret,
        type: "timestamp",
        id: raw,
      },
    ]);
    setContent(rep.text);
    setSelection({ start: caret, end: caret });
    triggerTyping();
  };

  const rawContent = entitiesToRawMarkdown(content, entities);

  const canSubmit = () => {
    if (editingMessage) {
      return (
        !!rawContent.trim() &&
        rawContent.trim() !== (editingMessage.content ?? "").trim()
      );
    }

    const hasText =
      !!content && !!content.trim() && !!content.replace(/\r?\n|\r/g, "");

    return hasText || stickers.length > 0 || attachments.length > 0;
  };

  const pickAttachments = async () => {
    if (denySendingMessages || !canAttachFiles || editingMessage) return;
    if (attachments.length >= MAX_ATTACHMENTS) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsMultipleSelection: true,
      quality: 1,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });

    if (result.canceled) return;

    const next = result.assets
      .filter((a) => (a.fileSize ?? 0) <= MAX_ATTACHMENT_SIZE)
      .map((a) => {
        const isVideo = a.type === "video";
        const type = a.mimeType ?? (isVideo ? "video/mp4" : "image/jpeg");
        const name = resolvePickedAttachmentName(a.fileName, type, isVideo);
        return {
          uri: a.uri,
          type: withJxlType(type, name),
          name,
          size: a.fileSize ?? undefined,
          spoiler: false,
        };
      });

    setAttachments((prev) => [...prev, ...next].slice(0, MAX_ATTACHMENTS));
  };

  const pickFiles = async () => {
    if (denySendingMessages || !canAttachFiles || editingMessage) return;
    if (attachments.length >= MAX_ATTACHMENTS) return;

    const result = await DocumentPicker.getDocumentAsync({
      type: PICKER_FILE_TYPES,
      multiple: true,
      copyToCacheDirectory: true,
    });

    if (result.canceled) return;

    const next = result.assets
      .map((asset) => ({
        uri: asset.uri,
        type: withJxlType(asset.mimeType ?? "", asset.name),
        name: asset.name,
        size: asset.size ?? undefined,
        spoiler: false,
      }))
      .filter(
        (file) =>
          ACCEPTED_FILE_TYPE_SET.has(file.type) &&
          (file.size ?? 0) <= MAX_ATTACHMENT_SIZE,
      );

    setAttachments((prev) => [...prev, ...next].slice(0, MAX_ATTACHMENTS));
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleAttachmentSpoiler = (index: number) => {
    setAttachments((prev) =>
      prev.map((file, i) =>
        i === index ? { ...file, spoiler: !file.spoiler } : file,
      ),
    );
  };

  const expandCustomEmoji = (text: string) => {
    const currentMember = channel.spaceId
      ? app.spaces.get(channel.spaceId)?.members.me
      : null;

    return expandCustomEmojiShortcodes(text, (name) =>
      findCustomEmojiByLabel(
        app.expressions.all,
        name,
        meId ?? "",
        currentMember,
        channel,
        app.spaces.all.map((space) => space.id),
      ),
    );
  };

  const saveEdit = async (message: Message) => {
    if (!canSubmit() || saving) return;

    setSaving(true);
    try {
      await message.edit(expandCustomEmoji(rawContent));
      restoreDraft();
    } catch (editError) {
      const error = formatRestError(editError, t("unknownError"));
      const sysMessage = await createSystemMessage(
        app,
        channel.id,
        error,
        messageFlags.Ephemeral,
      );
      if (sysMessage) channel.messages.add(sysMessage);
    } finally {
      setSaving(false);
    }
  };

  const sendContent = async (
    text: string,
    stickerList: Expression[] = [],
    fileList: PickedAttachment[] = [],
  ) => {
    const trimmed = text.trim();
    if (!trimmed && stickerList.length === 0 && fileList.length === 0) return;
    if (slowmodeRemainingSeconds > 0) {
      shakeForSlowmode();
      return;
    }

    stopTyping();

    const nonce = Snowflake.generate();
    const author = app.account!.raw;
    const stickerIds = stickerList.map((sticker) => sticker.id);
    const replyingTo = channelReply;
    const repliedToId = replyingTo?.id;
    const mentionReply = app.replyMention;

    if (!channel.messages.hasNewer)
      recordSendFlight(nonce, composerRowRef.current);

    const msg = app.queue.add({
      id: nonce,
      content: text,
      author,
      authorId: author.id,
      channelId: channel.id,
      spaceId: channel.space?.id ?? null,
      createdAt: new Date().toISOString(),
      type: repliedToId ? MessageType.Reply : MessageType.Default,
      expressionIds: stickerIds,
      expressions: stickerList.map((sticker) => sticker.toJSON()),
      repliedToId,
      repliedTo: replyingTo ?? null,
      mentionReply,
      attachments: fileList,
    });

    app.setReplyingTo(null);
    if (slowmodeApplies) channel.startSlowmode();

    try {
      if (text.length >= 2000) {
        throw new HttpException(HttpStatusCode.Forbidden, t("messageTooLong"));
      }

      if (isDM && theyBlockedMe) {
        throw new HttpException(
          HttpStatusCode.Forbidden,
          t("cannotMessagePerson"),
        );
      }

      await channel.sendMessage(msg.buildRequestBody(), msg);
      if (fileList.length > 0)
        void queryClient.invalidateQueries({
          queryKey: UPLOAD_QUOTA_QUERY_KEY,
        });
    } catch (e) {
      const retryAfterSeconds = getRetryAfterSeconds(e);
      if (retryAfterSeconds) channel.startSlowmode(retryAfterSeconds);
      else if (slowmodeApplies) channel.clearSlowmode();

      if (isAutoModBlockError(e)) {
        msg.delete();
        return;
      }

      const error = formatRestError(e, t("unknownError"));

      msg.fail(error);

      const sysMessage = await createSystemMessage(
        app,
        channel.id,
        error,
        messageFlags.Ephemeral,
      );
      if (sysMessage) channel.messages.add(sysMessage);
    }
  };

  const scheduleContent = async (
    time: Date,
    text: string,
    stickerList: Expression[],
    fileList: PickedAttachment[],
  ) => {
    setSaving(true);
    try {
      await createScheduledMessage(app, channel.id, {
        content: text.trim(),
        stickerIds: stickerList.map((sticker) => sticker.id),
        attachments: fileList,
        repliedToId: channelReply?.id,
        mentionReply: app.replyMention,
        scheduledFor: time,
      });
      if (fileList.length > 0)
        void queryClient.invalidateQueries({
          queryKey: UPLOAD_QUOTA_QUERY_KEY,
        });
      setContent("");
      setEntities([]);
      setSelection({ start: 0, end: 0 });
      setStickers([]);
      setAttachments([]);
      clearDraft();
      app.setReplyingTo(null);
      setPendingScheduleTime(null);
      app.toasts.success(
        t("scheduledMessages.scheduledToast", {
          time: dayjs(time).format("ddd, MMM D · h:mm A"),
        }),
      );
    } catch (error) {
      app.toasts.error(formatRestError(error, t("unknownError")));
    } finally {
      setSaving(false);
    }
  };

  const scheduleOptions = (): PickTimeOptions => ({
    key: `schedule-message-${channel.id}`,
    title: t("scheduledMessages.pickTitle"),
    presets: MESSAGE_SCHEDULE_PRESETS.map((preset) => ({
      key: preset,
      label: schedulePresetLabel(
        t,
        preset,
        resolveMessageSchedulePreset(preset),
      ),
      resolve: () => resolveMessageSchedulePreset(preset),
    })),
    customLabel: t("reminders.custom"),
    customTitle: t("scheduledMessages.pickTitle"),
    confirmLabel: t("scheduledMessages.setTime"),
    initial: pendingScheduleTime ?? undefined,
    onConfirm: async (time) => {
      setPendingScheduleTime(time);
      return true;
    },
  });

  const openSchedulePicker = () => openPickTime(scheduleOptions());

  const canCreateThread =
    channel.type === ChannelType.Text &&
    !!channel.space?.members.me?.canCreateThread(channel);

  const openPlusSheet = () =>
    openSheetPage(
      <ComposerPlusPage
        canAttachFiles={canAttachFiles}
        onPickPhotos={() => void pickAttachments()}
        onPickFiles={() => void pickFiles()}
        scheduleOptions={scheduleOptions}
        onInsertTimestamp={insertTimestamp}
        threadParent={canCreateThread ? channel : undefined}
      />,
      {
        key: `composer-plus-${channel.id}`,
        title: t("scheduledMessages.plusMenu"),
      },
    );

  const handleSelectionChange = (nextSelection: Selection) => {
    const hadRange = selection.start !== selection.end;
    const hasRange = nextSelection.start !== nextSelection.end;
    if (hadRange && !hasRange) setFormattingToolbarOpen(false);
    setSelection(nextSelection);
  };

  const sendMessage = async () => {
    if (editingMessage) {
      await saveEdit(editingMessage);
      return;
    }

    if (!canSubmit()) return;

    if (commandSearch) {
      if (loadingCommands) return;
      const matches = findTypedCommands();
      if (matches.length > 0) {
        if (matches.length === 1) pickCommand(matches[0]);
        return;
      }
    }
    setFormattingToolbarOpen(false);

    const text = expandCustomEmoji(rawContent);
    const stickerList = stickers;
    const fileList = canAttachFiles ? attachments : [];

    if (isOverUploadQuota && fileList.length > 0) {
      app.toasts.error(uploadQuotaOverText);
      return;
    }

    if (pendingScheduleTime) {
      await scheduleContent(pendingScheduleTime, text, stickerList, fileList);
      return;
    }

    if (slowmodeRemainingSeconds > 0) {
      shakeForSlowmode();
      return;
    }

    setContent("");
    setEntities([]);
    setSelection({ start: 0, end: 0 });
    setStickers([]);
    setAttachments([]);
    clearDraft();

    await sendContent(text, stickerList, fileList);
  };

  const handleSelectEmoji = (emoji: PickerEmoji, skinTone: SkinTone) => {
    const unified =
      (skinTone && emoji.skinVariations?.[skinTone]?.unified) || emoji.unified;
    insertIntoComposer(unifiedToEmoji(unified));
  };

  const handleSelectCustomEmoji = (expression: Expression) => {
    const currentMember = channel.spaceId
      ? app.spaces.get(channel.spaceId)?.members.me
      : null;
    const label = getCustomEmojiLabel(
      app.expressions.all,
      expression,
      meId ?? "",
      currentMember,
      channel,
      app.spaces.all.map((space) => space.id),
    );
    insertIntoComposer(`:${label}:`);
  };

  const handleSelectGif = (gif: GifResult) => {
    if (denySendingMessages || editingMessage) return;
    setContent("");
    setEntities([]);
    setSelection({ start: 0, end: 0 });
    setStickers([]);
    clearDraft();
    void sendContent(resolveGifSendUrl(gif));
  };

  const handleSelectSticker = (sticker: Expression) => {
    setStickers((prev) => {
      if (prev.some((entry) => entry.id === sticker.id)) return prev;
      if (prev.length >= MAX_STICKERS) return prev;
      return [...prev, sticker];
    });
  };

  const handleRemoveSticker = (stickerId: string) => {
    setStickers((prev) => prev.filter((sticker) => sticker.id !== stickerId));
  };

  const placeholder = (() => {
    if (denySendingMessages) {
      const timedOutUntil = isDM ? null : timedOutUntilIn(app, channel);
      if (timedOutUntil)
        return t("composer.placeholder.timedOut", {
          date: dayjs(timedOutUntil).format("MMM D, YYYY h:mm A"),
        });
      const verificationBlock = isDM ? null : verificationBlockIn(app, channel);
      if (verificationBlock)
        return verificationBlock.reason === "rules"
          ? t("composer.placeholder.acceptRules")
          : verificationBlock.reason === "email"
            ? t("composer.placeholder.verifyEmail")
            : t("composer.placeholder.verificationWait");
      return isDM
        ? t("composer.placeholder.blocked")
        : t("composer.placeholder.noPermission");
    }

    if (editingMessage) return t("composer.placeholder.edit");

    if (isDM) {
      if (isGroupDM) {
        return channel.name
          ? t("composer.placeholder.dm", { name: channel.name })
          : t("composer.placeholder.groupFallback");
      }

      const name = channel.dmRecipient?.displayName;
      return name
        ? t("composer.placeholder.dm", { name })
        : t("composer.placeholder.dmFallback");
    }

    return channel.name
      ? t("composer.placeholder.channel", {
          channel: markdownToPlainText(channel.name),
        })
      : t("composer.placeholder.channelFallback");
  })();

  const handleContentChange = (next: string) => {
    setContent(next);
    if (!canUseCommands || isCommandDismissed || !COMMAND_SEARCH.test(next))
      triggerTyping();
  };

  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const composerElevation = app.settings?.preferEmbossed ? 3 : 0;

  return (
    <Paper
      surfaceRole={hasWallpaper ? "composer" : undefined}
      elevation={hasWallpaper ? 0 : composerElevation}
      style={{
        flexShrink: 0,
        flexGrow: 0,
        ...(hasWallpaper ? null : { backgroundColor: theme.colors.surface }),
        paddingHorizontal: 12,
        paddingBottom: composerBottomPadding,
        paddingTop: editingMessage ? 0 : 12,
        borderTopWidth: 1,
        borderTopColor: `${theme.colors.neutral}33`,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
      }}
    >
      <Animated.View style={shakeStyle}>
        {channelReply && !editingMessage && (
          <Paper
            surfaceRole={hasWallpaper ? "card" : undefined}
            elevation={hasWallpaper ? 0 : composerElevation}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              paddingHorizontal: 12,
              paddingVertical: 10,
              marginBottom: 8,
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
            }}
          >
            <Typography
              level="body-xs"
              textColor="secondary"
              style={{ flex: 1 }}
            >
              {t("reply.banner", {
                name:
                  channelReply.author?.displayName ??
                  t(missingAuthorKey(channelReply)),
              })}
            </Typography>
            {channelReply.authorId !== app.account?.id && (
              <Pressable onPress={() => app.setReplyMention(!app.replyMention)}>
                <Typography
                  level="body-xs"
                  weight={700}
                  color={app.replyMention ? "info" : undefined}
                  textColor={app.replyMention ? undefined : "secondary"}
                >
                  {app.replyMention
                    ? t("composer.mentionOn")
                    : t("composer.mentionOff")}
                </Typography>
              </Pressable>
            )}
            <IconButton
              padding={6}
              onPress={() => app.setReplyingTo(null)}
              accessibilityLabel={t("edit.cancelReplyA11y")}
            >
              <XIcon size={20} />
            </IconButton>
          </Paper>
        )}

        {editingMessage && (
          <Box
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              paddingTop: 10,
              paddingBottom: 10,
              marginBottom: 8,
              borderBottomWidth: 1,
              borderBottomColor: `${theme.colors.neutral}33`,
            }}
          >
            <PencilSimpleIcon
              size={16}
              color={theme.colors.primary}
              weight="fill"
            />
            <Typography
              level="body-sm"
              style={{ flex: 1, color: theme.colors.primary }}
            >
              {t("edit.banner")}
            </Typography>
            <IconButton
              padding={6}
              onPress={cancelEditing}
              accessibilityLabel={t("edit.cancelA11y")}
            >
              <XIcon size={20} />
            </IconButton>
          </Box>
        )}

        {stickers.length > 0 && (
          <Box
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              paddingBottom: 10,
              marginBottom: 8,
              borderBottomWidth: 1,
              borderBottomColor: `${theme.colors.neutral}33`,
            }}
          >
            {stickers.map((sticker) => (
              <Box
                key={sticker.id}
                style={{
                  position: "relative",
                  width: feedSizes.sticker,
                  height: feedSizes.sticker,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Image
                  source={{ uri: sticker.url }}
                  style={{ width: feedSizes.asset, height: feedSizes.asset }}
                  resizeMode="contain"
                />
                <IconButton
                  padding={4}
                  onPress={() => handleRemoveSticker(sticker.id)}
                  accessibilityLabel={t("composer.removeSticker")}
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    backgroundColor: `${theme.colors.neutral}88`,
                    borderRadius: 999,
                  }}
                >
                  <XIcon size={12} />
                </IconButton>
              </Box>
            ))}
          </Box>
        )}

        {attachments.length > 0 && (
          <Box
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              paddingBottom: 10,
              marginBottom: 8,
              borderBottomWidth: 1,
              borderBottomColor: `${theme.colors.neutral}33`,
            }}
          >
            {attachments.map((file, index) => {
              const isImage = file.type.startsWith("image/");
              const isVideo = file.type.startsWith("video/");
              const isSpoiler = file.spoiler ?? false;
              const previewSize = feedSizes.sticker;
              const canMarkSpoiler = isImage || isVideo;
              const hasPreview = canPreviewImage(file.type) || isVideo;

              return (
                <Box
                  key={`${file.uri}-${index}`}
                  style={{
                    position: "relative",
                    width: hasPreview ? previewSize : undefined,
                    height: hasPreview ? previewSize : undefined,
                    maxWidth: hasPreview
                      ? undefined
                      : scaledLayoutSize(160, fontScale, 1.75),
                    paddingVertical: hasPreview
                      ? 0
                      : scaledLayoutSize(6, fontScale, 1.35),
                    paddingHorizontal: hasPreview
                      ? 0
                      : scaledLayoutSize(10, fontScale, 1.35),
                    borderRadius: hasPreview ? 10 : 999,
                    overflow: "hidden",
                    backgroundColor: theme.colors.surface,
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    gap: 6,
                  }}
                >
                  {hasPreview ? (
                    <>
                      <Image
                        source={{ uri: file.uri }}
                        style={{
                          width: previewSize,
                          height: previewSize,
                          opacity: isSpoiler ? 0.35 : 1,
                        }}
                        blurRadius={isSpoiler ? 12 : 0}
                        resizeMode="cover"
                        accessibilityLabel={file.name}
                      />
                      {isVideo && (
                        <Box
                          style={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            top: 0,
                            bottom: 0,
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: "rgba(0,0,0,0.35)",
                          }}
                          pointerEvents="none"
                        >
                          <PlayIcon size={22} weight="fill" color="#fff" />
                        </Box>
                      )}
                    </>
                  ) : (
                    <>
                      {canMarkSpoiler ? (
                        <IconButton
                          padding={2}
                          color={isSpoiler ? "warning" : undefined}
                          onPress={() => toggleAttachmentSpoiler(index)}
                          accessibilityLabel={t("composer.markAsSpoiler")}
                        >
                          <EyeSlashIcon size={12} weight="fill" />
                        </IconButton>
                      ) : (
                        <FileIcon
                          size={14}
                          weight="fill"
                          color={theme.colors.info}
                        />
                      )}
                      <Typography
                        level="body-xs"
                        truncate="single"
                        style={{
                          maxWidth: scaledLayoutSize(120, fontScale, 1.75),
                        }}
                      >
                        {file.name}
                      </Typography>
                    </>
                  )}
                  {canMarkSpoiler && hasPreview && (
                    <IconButton
                      padding={4}
                      color={isSpoiler ? "warning" : undefined}
                      onPress={() => toggleAttachmentSpoiler(index)}
                      accessibilityLabel={t("composer.markAsSpoiler")}
                      style={{
                        position: "absolute",
                        bottom: -4,
                        left: -4,
                        backgroundColor: `${theme.colors.neutral}88`,
                        borderRadius: 999,
                        zIndex: 1,
                      }}
                    >
                      <EyeSlashIcon size={12} weight="fill" />
                    </IconButton>
                  )}
                  <IconButton
                    padding={4}
                    onPress={() => removeAttachment(index)}
                    accessibilityLabel={t("composer.removeAttachment")}
                    style={{
                      position: "absolute",
                      top: -4,
                      right: -4,
                      backgroundColor: `${theme.colors.neutral}88`,
                      borderRadius: 999,
                      zIndex: 1,
                    }}
                  >
                    <XIcon size={12} />
                  </IconButton>
                </Box>
              );
            })}
          </Box>
        )}

        {attachments.length > 0 && uploadQuota && !uploadQuota.exempt && (
          <Box pb={1}>
            <Typography
              level="body-xs"
              textColor={isOverUploadQuota ? undefined : "muted"}
              style={
                isOverUploadQuota ? { color: theme.colors.danger } : undefined
              }
            >
              {isOverUploadQuota
                ? uploadQuotaOverText
                : t("composer.uploadQuotaLeft", {
                    remaining: formatBytes(uploadQuota.remaining),
                    limit: formatBytes(uploadQuota.limit),
                  })}
            </Typography>
          </Box>
        )}

        {pendingScheduleTime && !editingMessage && (
          <Paper
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              paddingHorizontal: 12,
              paddingVertical: 8,
              marginBottom: 8,
              borderRadius: 10,
            }}
          >
            <Pressable style={{ flex: 1 }} onPress={openSchedulePicker}>
              <Typography level="body-xs" textColor="secondary">
                {t("scheduledMessages.schedulingBanner", {
                  time: dayjs(pendingScheduleTime).format("MMMM D [at] h:mm A"),
                })}
              </Typography>
            </Pressable>
            <IconButton
              variant="plain"
              padding={4}
              onPress={() => setPendingScheduleTime(null)}
              accessibilityLabel={t("scheduledMessages.cancelScheduling")}
            >
              <XIcon size={14} />
            </IconButton>
          </Paper>
        )}

        {scheduledHereCount > 0 && !editingMessage ? (
          <Typography
            level="body-xs"
            textColor="muted"
            style={{ paddingHorizontal: 16, paddingBottom: 6 }}
          >
            {t("scheduledMessages.channelNotice", {
              count: scheduledHereCount,
            })}
          </Typography>
        ) : null}

        <Box
          ref={composerRowRef}
          style={{
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          {commandSearch && channelCommands ? (
            <CommandAutocomplete
              channel={channel}
              search={commandSearch[1]}
              channelCommands={channelCommands}
              onPick={pickCommand}
              onClose={() => setIsCommandDismissed(true)}
            />
          ) : null}
          {denySendingMessages || editingMessage ? null : (
            <IconButton
              padding={8}
              onPress={openPlusSheet}
              accessibilityLabel={t("scheduledMessages.plusMenu")}
              hitSlop={4}
              style={{ borderRadius: 999, marginRight: 6 }}
            >
              <PlusIcon size={20} weight="bold" />
            </IconButton>
          )}
          <MarkdownInput
            value={content}
            onChange={handleContentChange}
            selection={selection}
            onChangeSelection={handleSelectionChange}
            entities={entities}
            onChangeEntities={setEntities}
            channelId={channel.id}
            enableEmoticons={app.settings?.convertEmoticons ?? true}
            enableTagSuggestions={app.settings?.showMarkdownToolbar ?? true}
            formattingToolbarOpen={
              showFormattingButton && formattingToolbarOpen
            }
            placeholder={placeholder}
            editable={!denySendingMessages}
            nativeID={active ? CHAT_COMPOSER_NATIVE_ID : undefined}
            elevation={app.settings?.preferEmbossed ? 4 : 0}
            paddingLeft={14}
            paddingRight={
              14 +
              (showExpressionPicker ? 26 : 0) +
              (showFormattingButton ? 30 : 0)
            }
            paddingTop={12}
            paddingBottom={12}
            endAdornment={
              showFormattingButton || showExpressionPicker ? (
                <Box
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                >
                  {showFormattingButton ? (
                    <IconButton
                      padding={4}
                      onPress={() => setFormattingToolbarOpen((open) => !open)}
                      accessibilityLabel={t("common:markdown.formatting")}
                      accessibilityState={{ selected: formattingToolbarOpen }}
                      hitSlop={4}
                    >
                      <TextAaIcon
                        size={22}
                        weight="bold"
                        color={
                          formattingToolbarOpen
                            ? String(theme.colors.success)
                            : undefined
                        }
                      />
                    </IconButton>
                  ) : null}
                  {showExpressionPicker ? (
                    <IconButton
                      padding={4}
                      onPress={() =>
                        openExpressionPickerSheet(
                          channel,
                          {
                            onSelectEmoji: handleSelectEmoji,
                            onSelectCustomEmoji: handleSelectCustomEmoji,
                            onSelectGif: handleSelectGif,
                            onSelectSticker: handleSelectSticker,
                          },
                          { emojiOnly: !!editingMessage },
                        )
                      }
                      accessibilityLabel={t("composer.openExpressionPicker")}
                      hitSlop={4}
                    >
                      <SmileyIcon size={22} weight="fill" />
                    </IconButton>
                  ) : null}
                </Box>
              ) : undefined
            }
            style={{
              minHeight: scaledLayoutSize(44, fontScale, 1.5),
              maxHeight: composerMaxHeight,
              flex: 1,
              marginRight: 8,
              borderRadius: 999,
            }}
          />
          <IconButton
            padding={8}
            style={{
              borderRadius: 999,
            }}
            color="primary"
            onPress={() => void sendMessage()}
            disabled={!canSubmit() || saving || denySendingMessages}
            hitSlop={4}
          >
            {editingMessage ? (
              <CheckIcon size={20} weight="bold" />
            ) : (
              <PaperPlaneTiltIcon size={20} weight="fill" />
            )}
          </IconButton>
        </Box>
      </Animated.View>
    </Paper>
  );
});
