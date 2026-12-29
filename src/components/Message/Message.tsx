import { missingAuthorKey } from "@utils/missingAuthor";
import {
  MESSAGE_LONG_PRESS_DELAY,
  MessageLongPressProvider,
} from "@contexts/MessageLongPress.context";
import { RoleIcon } from "@components/Role/RoleIcon";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { UserProfileTrigger } from "@components/Profile/UserProfileTrigger";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { ExpressionType, MessageType } from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import { type MessageLike } from "@stores/objects/Message";
import { QueuedMessageStatus } from "@stores/objects/QueuedMessage";
import { GIF_ONLY_URL_PATTERN } from "@utils/gifs";
import {
  isMemberJoinMessage,
  isSystemMessageType,
  isSystemUser,
  memberJoinLineIndex,
} from "@mutualzz/client";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSendFlight } from "@hooks/useSendFlight";
import { useMessageActions } from "./MessageActionsPage";
import { MessageAuthor } from "./MessageAuthor";
import {
  MessageBase,
  MessageContent,
  MessageContentText,
  EditedIndicator,
  MessageDetails,
  MessageInfo,
  MessageRow,
  ReplyAuthorName,
  ReplyConnectorArea,
  ReplyConnectorLine,
  ReplyContent,
  ReplyContentText,
  ReplySection,
} from "./MessageBase";
import { CommandStateText } from "@components/Commands/CommandStateText";
import { CommandUsedLine } from "@components/Commands/CommandUsedLine";
import { MessageComponents } from "@components/MessageComponents/MessageComponents";
import { EphemeralFooter } from "./EphemeralFooter";
import { MessageEmbed } from "./MessageEmbed";
import { CodedLinkPreview } from "@components/Space/CodedLinkPreview";
import { shouldHideInviteUrlContent } from "@mutualzz/client";
import { MessageReactions } from "./MessageReactions";
import { ThreadChip } from "@components/Thread/ThreadChip";
import { MessageSticker } from "./MessageSticker";
import { MessageAttachment } from "./MessageAttachment";
import { NsfwMediaBlur } from "./NsfwMediaBlur";
import { PendingAttachments } from "./PendingAttachments";
import { JumpHighlight } from "./JumpHighlight";
import { Message as MessageModel } from "@stores/objects/Message";
import { QueuedMessage } from "@stores/objects/QueuedMessage";
import {
  resolveNameStyle,
  UserDisplayName,
} from "@components/User/UserDisplayName";

interface Props {
  message: MessageLike;
  header?: boolean;
  showAvatar?: boolean;
  compact?: boolean;
  highlighted?: boolean;
}

export const Message = observer(
  ({
    message,
    header,
    showAvatar = !!header,
    compact = false,
    highlighted,
  }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const space = message.spaceId ? app.spaces.get(message.spaceId) : null;
    const showLinkEmbeds = app.settings?.showLinkEmbeds ?? true;
    const isInNsfwChannel = message.channelId
      ? !!app.channels.get(message.channelId)?.isNsfw
      : false;
    const openMessageActions = useMessageActions();
    const isSent = message instanceof MessageModel;
    const isQueued = message instanceof QueuedMessage;
    const isEdited = isSent && message.edited;
    const isEphemeral = isSent && message.isEphemeral;

    const hasGifEmbed =
      "embeds" in message &&
      message.embeds?.some((embed) => embed.type === "gifv");

    const isOnlyGifUrl =
      hasGifEmbed &&
      !!message.content &&
      GIF_ONLY_URL_PATTERN.test(message.content.trim()) &&
      message.content.trim().split(/\s+/).length === 1;

    const hideInviteUrl =
      "codedLinks" in message &&
      shouldHideInviteUrlContent(
        message.content,
        message.codedLinks?.length ?? 0,
      );

    const stickerExpressions =
      "expressions" in message
        ? message.expressions.filter(
            (expression) => expression.type === ExpressionType.Sticker,
          )
        : [];

    const repliedMessage =
      message.type === MessageType.Reply && !message.isReplyBlocked
        ? (message.repliedTo ?? null)
        : null;

    const isHighlighted = Boolean(highlighted);
    const isFailed = isQueued && message.status === QueuedMessageStatus.Failed;

    const me = space?.members.me;
    const hasProperMention =
      isSent &&
      message.mentions.some(
        (mention) =>
          (mention.type === "user" && mention.id === app.account?.id) ||
          mention.type === "here" ||
          mention.type === "everyone" ||
          (mention.type === "role" && !!me?.roles.has(mention.id)),
      );

    const sendFlight = useSendFlight(message);

    const handleLongPress = () => {
      if (isEphemeral) return;
      if (isSent && !message.editing) openMessageActions(message);
      else if (isQueued && message.status === QueuedMessageStatus.Failed)
        openMessageActions(message);
    };

    const handleJumpToReplied = () => {
      if (!repliedMessage?.id || !message.channelId) return;
      app.requestJumpToMessage(message.channelId, repliedMessage.id);
    };

    return (
      <Animated.View
        ref={sendFlight.rowRef}
        onLayout={sendFlight.handleLayout}
        style={sendFlight.animatedStyle}
      >
        <Pressable
          disabled={
            (!isSent &&
              !(isQueued && message.status === QueuedMessageStatus.Failed)) ||
            (isSent && message.editing)
          }
          onLongPress={handleLongPress}
          delayLongPress={MESSAGE_LONG_PRESS_DELAY}
        >
          <MessageLongPressProvider value={handleLongPress}>
            <MessageBase
              header={header}
              highlight={
                hasProperMention ? String(theme.colors.warning) : isEphemeral
              }
              style={
                isSent && message.editing
                  ? {
                      borderLeftWidth: 2,
                      borderLeftColor: theme.colors.primary,
                      paddingLeft: 8,
                      marginLeft: -8,
                      opacity: 0.65,
                    }
                  : undefined
              }
            >
              {isHighlighted ? <JumpHighlight /> : null}
              {header && message.type === MessageType.Reply && (
                <Pressable
                  disabled={!repliedMessage}
                  onPress={handleJumpToReplied}
                  style={{ opacity: repliedMessage ? 1 : 0.85 }}
                >
                  <ReplySection>
                    <ReplyConnectorArea>
                      <ReplyConnectorLine />
                    </ReplyConnectorArea>
                    <ReplyContent>
                      {repliedMessage ? (
                        <>
                          {!compact && (
                            <UserAvatar
                              user={repliedMessage.author}
                              member={repliedMessage.member}
                              size="sm"
                            />
                          )}
                          <ReplyAuthorName>
                            <UserDisplayName
                              userId={repliedMessage.author?.id}
                              nameStyle={
                                isSystemUser(repliedMessage.author)
                                  ? null
                                  : resolveNameStyle(
                                      repliedMessage.author
                                        ? repliedMessage.space?.members.get(
                                            repliedMessage.author.id,
                                          )
                                        : null,
                                      repliedMessage.author,
                                    )
                              }
                              level="body-xs"
                              textColor="muted"
                            >
                              {isSystemUser(repliedMessage.author) &&
                              !isSystemMessageType(repliedMessage.type)
                                ? t("unknown")
                                : (repliedMessage.author?.displayName ??
                                  t(missingAuthorKey(repliedMessage)))}
                            </UserDisplayName>
                            <RoleIcon
                              role={repliedMessage.member?.iconRole}
                              size={14}
                            />
                          </ReplyAuthorName>
                          <ReplyContentText>
                            <View style={styles.replyMarkdown}>
                              {isMemberJoinMessage(repliedMessage) ? (
                                <Typography
                                  textColor="muted"
                                  level="body-xs"
                                  truncate="single"
                                >
                                  {t(
                                    `system.memberJoin.lines.${memberJoinLineIndex(repliedMessage.id)}`,
                                    {
                                      name:
                                        repliedMessage.member?.displayName ??
                                        repliedMessage.author?.displayName ??
                                        t(missingAuthorKey(repliedMessage)),
                                    },
                                  )}
                                </Typography>
                              ) : (
                                <MarkdownRenderer
                                  role="preview"
                                  textColor="muted"
                                  level="body-xs"
                                  value={repliedMessage.content ?? ""}
                                  spaceId={message.channel?.spaceId ?? null}
                                />
                              )}
                            </View>
                          </ReplyContentText>
                        </>
                      ) : (
                        <Typography
                          level="body-xs"
                          textColor="muted"
                          style={{ fontStyle: "italic" }}
                        >
                          {t(
                            message.isReplyBlocked
                              ? "reply.blockedMessage"
                              : "reply.replyPreviewMissing",
                          )}
                        </Typography>
                      )}
                    </ReplyContent>
                  </ReplySection>
                </Pressable>
              )}

              {header && isSent && message.interaction && (
                <CommandUsedLine
                  interaction={message.interaction}
                  space={space}
                  compact={compact}
                />
              )}

              <MessageRow header={header && !compact}>
                <MessageInfo>
                  {compact || !showAvatar
                    ? null
                    : message.author && (
                        <UserProfileTrigger
                          user={message.author}
                          member={
                            space && message.author.id
                              ? space.members.get(message.author.id)
                              : undefined
                          }
                        >
                          <UserAvatar
                            user={message.author}
                            member={message.member}
                            size={header ? "lg" : "sm"}
                          />
                        </UserProfileTrigger>
                      )}
                </MessageInfo>
                <MessageContent>
                  {header && !compact && (
                    <Box
                      style={{
                        flexShrink: 1,
                        minWidth: 0,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <MessageAuthor message={message} space={space} />
                      <Typography level="body-sm" textColor="muted">
                        ·
                      </Typography>
                      <MessageDetails message={message} />
                    </Box>
                  )}

                  <MessageContentText
                    ref={sendFlight.textRef}
                    sending={
                      "status" in message &&
                      message.status === QueuedMessageStatus.Sending
                    }
                    failed={
                      "status" in message &&
                      message.status === QueuedMessageStatus.Failed
                    }
                  >
                    {compact && header && (
                      <Box style={{ marginBottom: 2 }}>
                        <MessageAuthor message={message} space={space} />
                      </Box>
                    )}

                    {isSent && message.commandState && (
                      <CommandStateText
                        state={message.commandState}
                        botName={
                          message.member?.displayName ??
                          message.author?.displayName ??
                          t(missingAuthorKey(message))
                        }
                      />
                    )}

                    {stickerExpressions.length > 0 && (
                      <Box
                        style={{
                          flexDirection: "row",
                          flexWrap: "wrap",
                          gap: 8,
                          marginBottom: 4,
                        }}
                      >
                        {stickerExpressions.map((sticker) => (
                          <MessageSticker key={sticker.id} sticker={sticker} />
                        ))}
                      </Box>
                    )}

                    {message.content && !isOnlyGifUrl && !hideInviteUrl && (
                      <Box
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        <MarkdownRenderer
                          variant="plain"
                          textColor={isFailed ? theme.colors.danger : "primary"}
                          spaceId={message.spaceId}
                          channelId={message.channelId}
                          value={message.content}
                        />
                        {isEdited && (
                          <EditedIndicator updatedAt={message.updatedAt} />
                        )}
                      </Box>
                    )}
                  </MessageContentText>

                  {isSent &&
                    "attachments" in message &&
                    (message.attachments?.length ?? 0) > 0 && (
                      <Box style={{ gap: 8, paddingBottom: 4 }}>
                        {message.attachments.map((attachment) => (
                          <NsfwMediaBlur
                            key={attachment.id}
                            active={!!attachment.nsfw && !isInNsfwChannel}
                          >
                            <MessageAttachment attachment={attachment} />
                          </NsfwMediaBlur>
                        ))}
                      </Box>
                    )}

                  {isQueued && message.attachments.length > 0 && (
                    <PendingAttachments
                      attachments={message.attachments}
                      progress={message.progress}
                    />
                  )}

                  {"embeds" in message &&
                    showLinkEmbeds &&
                    message.embeds.length > 0 && (
                      <Box
                        style={{
                          paddingBottom: 4,
                        }}
                      >
                        {message.embeds.map((embed, index) => (
                          <NsfwMediaBlur
                            key={index}
                            active={!!embed.nsfw && !isInNsfwChannel}
                          >
                            <MessageEmbed embed={embed} />
                          </NsfwMediaBlur>
                        ))}
                      </Box>
                    )}

                  {"codedLinks" in message && message.codedLinks.length > 0 && (
                    <Box style={{ gap: 8, paddingBottom: 4 }}>
                      {message.codedLinks.map((link) => (
                        <CodedLinkPreview key={link.code} link={link} />
                      ))}
                    </Box>
                  )}

                  {isSent && message.components.length > 0 && (
                    <MessageComponents message={message} />
                  )}

                  {isSent && "threadSummary" in message && (
                    <ThreadChip message={message} />
                  )}

                  {isSent && <MessageReactions message={message} />}
                  {isEphemeral && (
                    <EphemeralFooter onDismiss={() => message.dismiss()} />
                  )}
                </MessageContent>
              </MessageRow>
            </MessageBase>
          </MessageLongPressProvider>
        </Pressable>
      </Animated.View>
    );
  },
);

const styles = StyleSheet.create({
  replyMarkdown: {
    flex: 1,
    minWidth: 0,
    maxHeight: 18,
    overflow: "hidden",
  },
});
