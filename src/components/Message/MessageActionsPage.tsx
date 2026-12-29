import { missingAuthorKey } from "@utils/missingAuthor";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { UnicodeEmoji } from "@components/emojis/UnicodeEmoji";
import { useEmojiPickerPage } from "@components/Expression/EmojiPickerPage";
import { usePickTimePage } from "@components/Inbox/PickTimePage";
import { BotCommandsSection } from "@components/Commands/BotCommandsSection";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection, SheetSections } from "@components/Sheet/SheetSection";
import { UserAvatar } from "@components/User/UserAvatar";
import { useRecentEmojis } from "@hooks/useRecentEmojis";
import { useReport } from "@hooks/useReport";
import { useSheet, useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { useMessageThreadAction } from "@hooks/useMessageThreadAction";
import {
  REMINDER_PRESETS,
  expressionToReactionEmoji,
  isSystemMessageType,
  pickerEmojiToReactionEmoji,
  resolveReminderPreset,
} from "@mutualzz/client";
import { ApplicationCommandType } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-native";
import { Message, type MessageLike } from "@stores/objects/Message";
import type { QueuedMessage } from "@stores/objects/QueuedMessage";
import {
  useScaledSquareSize,
  useScaledTouchTarget,
} from "@utils/accessibilityLayout";
import { buildMessageUrl } from "@utils/appUrl";
import {
  getQuickReactionItems,
  type QuickReactionItem,
} from "@utils/quickReactionEmojis";
import dayjs from "dayjs";
import * as Clipboard from "expo-clipboard";
import { observer } from "mobx-react-lite";
import {
  ArrowBendUpLeftIcon,
  ChatsCircleIcon,
  BookmarkSimpleIcon,
  CopyIcon,
  FlagIcon,
  LinkIcon,
  PencilSimpleIcon,
  PushPinIcon,
  PushPinSlashIcon,
  SmileyIcon,
  TrashIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, View } from "react-native";

const QUICK_REACTION_COUNT = 4;
const QUICK_TILE_ALPHA = 13;
const HEADER_AVATAR_SIZE = 32;
const HOUR_MS = 60 * 60 * 1000;

const messageTimestamp = (message: MessageLike) =>
  dayjs(message.createdAt).format("ddd, MMM D · h:mm A");

interface QuickTileProps {
  label: string;
  onPress: () => void;
  children: ReactNode;
}

const QuickTile = ({ label, onPress, children }: QuickTileProps) => {
  const { theme } = useTheme();
  const minHeight = useScaledTouchTarget(48);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.quickTile,
        {
          minHeight,
          backgroundColor: formatColor(theme.colors.neutral, {
            alpha: pressed ? QUICK_TILE_ALPHA * 2 : QUICK_TILE_ALPHA,
            format: "hexa",
          }),
        },
      ]}
    >
      {children}
    </Pressable>
  );
};

const QuickReactionEmoji = ({ item }: { item: QuickReactionItem }) => {
  const iconSize = useScaledSquareSize(26);

  return item.kind === "custom" ? (
    <Image
      source={{ uri: item.url }}
      style={{ width: iconSize, height: iconSize }}
      resizeMode="contain"
    />
  ) : (
    <UnicodeEmoji value={item.unicode} size={iconSize} />
  );
};

const MessageActionsPage = observer(({ message }: { message: Message }) => {
  const app = useAppStore();
  const page = useSheetPage();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { recents, addRecentStandard, addRecentCustom } = useRecentEmojis();
  const { open: openReport } = useReport();
  const openEmojiPicker = useEmojiPickerPage();
  const openPickTime = usePickTimePage();
  const confirmDelete = useConfirmDelete();
  const threadAction = useMessageThreadAction(message);

  const stillExists = !!message.channel?.messages.get(message.id);

  useEffect(() => {
    if (!stillExists) void page.close();
  }, [page, stillExists]);

  const isPinnedNotice = isSystemMessageType(message.type);
  const isBookmarked = app.bookmarks.has(message.id);
  const reminder = app.reminders.get(message.id);
  const quickItems = getQuickReactionItems(app, recents, QUICK_REACTION_COUNT);

  const deleteMessage = async () => {
    await page.close();
    await confirmDelete({
      title: t("actions.deleteMessage"),
      description: t("message.deleteConfirm"),
      onConfirm: () => message.delete(),
    });
  };

  if (isPinnedNotice) {
    return (
      <SheetPage>
        <SheetSections>
          {message.canDelete ? (
            <SheetSection>
              <SheetRow
                label={t("actions.deleteMessage")}
                icon={TrashIcon}
                danger
                onPress={() => void deleteMessage()}
              />
            </SheetSection>
          ) : null}
        </SheetSections>
      </SheetPage>
    );
  }

  const react = (item: QuickReactionItem) => {
    if (item.kind === "standard") {
      const [unified, ...rest] = item.key.split(":");
      addRecentStandard(unified, rest.join(":") || null);
    } else {
      addRecentCustom(
        item.expression.id,
        item.expression.name,
        item.expression.url,
        item.expression.animated,
      );
    }
    void message.toggleReaction(item.toReaction()).catch(() => undefined);
    void page.close();
  };

  const openReactionPicker = () =>
    openEmojiPicker(t("actions.addReaction"), {
      onSelectEmoji: (emoji, skinTone) => {
        addRecentStandard(emoji.unified, skinTone);
        void message
          .toggleReaction(pickerEmojiToReactionEmoji(emoji, skinTone))
          .catch(() => undefined);
        void page.close();
      },
      onSelectCustomEmoji: (expression) => {
        addRecentCustom(
          expression.id,
          expression.name,
          expression.url,
          expression.animated,
        );
        void message
          .toggleReaction(expressionToReactionEmoji(expression))
          .catch(() => undefined);
        void page.close();
      },
    });

  const reply = async () => {
    await page.close();
    app.setReplyingTo(message);
  };

  const edit = async () => {
    await page.close();
    message.setEditing(true);
  };

  const copyText = async () => {
    if (message.content) {
      await Clipboard.setStringAsync(message.content).catch(() => undefined);
    }
    void page.close();
  };

  const copyLink = async () => {
    if (message.channelId) {
      await Clipboard.setStringAsync(
        buildMessageUrl(message.spaceId, message.channelId, message.id),
      ).catch(() => undefined);
    }
    void page.close();
  };

  const togglePinned = () => {
    void message.togglePinned().catch(() => undefined);
    void page.close();
  };

  const toggleBookmark = () => {
    void app.bookmarks.toggle(message.id);
    void page.close();
  };

  const openRemindMe = () =>
    openPickTime({
      key: `remind-message-${message.id}`,
      title: t("actions.remindMe"),
      presets: REMINDER_PRESETS.map((preset) => ({
        key: preset,
        label: t(`reminders.presets.${preset}`),
        resolve: () => resolveReminderPreset(preset),
        value: "time",
      })),
      customLabel: t("reminders.custom"),
      customTitle: t("reminders.customTitle"),
      customHint: t("reminders.customInvalid"),
      confirmLabel: t("reminders.set"),
      initial:
        reminder && !reminder.firedAt
          ? new Date(reminder.remindAt)
          : new Date(Date.now() + HOUR_MS),
      removeLabel: t("actions.removeReminder"),
      onRemove: reminder
        ? () => void app.reminders.complete(message.id)
        : undefined,
      onConfirm: async (time) =>
        (await app.reminders.schedule(message.id, time)).ok,
    });

  const report = () =>
    openReport({
      targetType: "message",
      targetId: message.id,
      contentLabel: t("report.thisMessage"),
    });

  return (
    <SheetPage>
      <SheetSections>
        {message.canReact ? (
          <View style={styles.quickRow}>
            {quickItems.map((item) => (
              <QuickTile
                key={item.key}
                label={t("actions.reactWith", { emoji: item.title })}
                onPress={() => react(item)}
              >
                <QuickReactionEmoji item={item} />
              </QuickTile>
            ))}
            <QuickTile
              label={t("actions.addReaction")}
              onPress={openReactionPicker}
            >
              <SmileyIcon
                size={24}
                weight="fill"
                color={theme.typography.colors.primary}
              />
            </QuickTile>
          </View>
        ) : null}
        <SheetSection>
          <SheetRow
            label={t("actions.reply")}
            icon={ArrowBendUpLeftIcon}
            onPress={() => void reply()}
          />
          {message.content ? (
            <SheetRow
              label={t("actions.copyText")}
              icon={CopyIcon}
              onPress={() => void copyText()}
            />
          ) : null}
          {!message.flags.has("Ephemeral") ? (
            <SheetRow
              label={t("actions.copyMessageLink")}
              icon={LinkIcon}
              onPress={() => void copyLink()}
            />
          ) : null}
          {message.isMine ? (
            <SheetRow
              label={t("actions.editMessage")}
              icon={PencilSimpleIcon}
              onPress={() => void edit()}
            />
          ) : null}
          {threadAction ? (
            <SheetRow
              label={threadAction.label}
              icon={ChatsCircleIcon}
              onPress={() => void threadAction.run()}
            />
          ) : null}
        </SheetSection>
        <SheetSection>
          {message.canPin ? (
            <SheetRow
              label={
                message.pinned
                  ? t("actions.unpinMessage")
                  : t("actions.pinMessage")
              }
              icon={message.pinned ? PushPinSlashIcon : PushPinIcon}
              onPress={togglePinned}
            />
          ) : null}
          <SheetRow
            label={
              isBookmarked ? t("actions.removeBookmark") : t("actions.bookmark")
            }
            icon={BookmarkSimpleIcon}
            iconWeight={isBookmarked ? "fill" : "regular"}
            onPress={toggleBookmark}
          />
          <SheetRow
            label={t("actions.remindMe")}
            caret
            onPress={openRemindMe}
          />
        </SheetSection>
        <BotCommandsSection
          channel={message.channel}
          type={ApplicationCommandType.Message}
          targetId={message.id}
        />
        {message.canDelete || !message.isMine ? (
          <SheetSection>
            {message.canDelete ? (
              <SheetRow
                label={t("actions.deleteMessage")}
                icon={TrashIcon}
                danger
                onPress={() => void deleteMessage()}
              />
            ) : null}
            {!message.isMine ? (
              <SheetRow
                label={t("actions.reportMessage")}
                icon={FlagIcon}
                danger
                onPress={report}
              />
            ) : null}
          </SheetSection>
        ) : null}
      </SheetSections>
    </SheetPage>
  );
});

const QueuedMessageActionsPage = observer(
  ({ message }: { message: QueuedMessage }) => {
    const page = useSheetPage();
    const { t } = useTranslation("common");

    return (
      <SheetPage>
        <SheetSections>
          <SheetSection>
            <SheetRow
              label={t("delete")}
              icon={TrashIcon}
              danger
              onPress={() => {
                message.delete();
                void page.close();
              }}
            />
          </SheetSection>
        </SheetSections>
      </SheetPage>
    );
  },
);

export function useMessageActions() {
  const app = useAppStore();
  const { open } = useSheet();
  const { t } = useTranslation("chat");

  return useCallback(
    (message: MessageLike) => {
      const author =
        message.author ?? (message instanceof Message ? null : app.account);
      const member = message.spaceId
        ? app.spaces.get(message.spaceId)?.members.get(message.authorId)
        : undefined;
      const entity = {
        avatar: (
          <UserAvatar user={author ?? undefined} size={HEADER_AVATAR_SIZE} />
        ),
        name:
          member?.displayName ??
          author?.displayName ??
          t(missingAuthorKey(message)),
        detail: messageTimestamp(message),
      };

      if (message instanceof Message) {
        open(<MessageActionsPage message={message} />, {
          key: `message-actions-${message.id}`,
          header: "entity",
          entity,
        });
        return;
      }

      open(<QueuedMessageActionsPage message={message} />, {
        key: `queued-message-actions-${message.id}`,
        header: "entity",
        entity,
      });
    },
    [app.account, app.spaces, open, t],
  );
}

const styles = StyleSheet.create({
  quickRow: {
    flexDirection: "row",
    gap: 8,
  },
  quickTile: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
});
