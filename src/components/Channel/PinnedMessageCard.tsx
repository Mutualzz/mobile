import { missingAuthorKey } from "@utils/missingAuthor";
import { Button } from "@components/Button";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { MessageAttachment } from "@components/Message/MessageAttachment";
import { NsfwMediaBlur } from "@components/Message/NsfwMediaBlur";
import { MessageEmbed } from "@components/Message/MessageEmbed";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import type { APIMessage, APIUser } from "@mutualzz/types";
import { ExpressionType } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import type { Space } from "@stores/objects/Space";
import { Expression } from "@stores/objects/Expression";
import { shouldHideInviteUrlContent } from "@mutualzz/client";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet } from "react-native";

const DIVIDER_ALPHA = 55;

interface Props {
  message: APIMessage;
  space?: Space | null;
  first?: boolean;
  onJump: () => void;
}

function authorName(user: APIUser, space: Space | null | undefined) {
  const member = space?.members.get(user.id);
  return member?.displayName ?? user.globalName ?? user.username;
}

export const PinnedMessageCard = observer(
  ({ message, space, first = false, onJump }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const showLinkEmbeds = app.settings?.showLinkEmbeds ?? true;
    const isInNsfwChannel = message.channelId
      ? !!app.channels.get(message.channelId)?.isNsfw
      : false;
    const author = message.author;
    const stickers =
      message.expressions?.filter(
        (item) => item.type === ExpressionType.Sticker,
      ) ?? [];

    const hideInviteUrl = shouldHideInviteUrlContent(
      message.content ?? "",
      message.codedLinks?.length ?? 0,
    );

    const displayName = author
      ? authorName(author, space)
      : t(missingAuthorKey(message));
    const showUsername =
      author && displayName.toLowerCase() !== author.username.toLowerCase();

    return (
      <Box
        style={{
          paddingVertical: 12,
          paddingHorizontal: 16,
          gap: 8,
          borderTopWidth: first ? 0 : StyleSheet.hairlineWidth,
          borderTopColor: formatColor(theme.colors.neutral, {
            alpha: DIVIDER_ALPHA,
            format: "hexa",
          }),
          overflow: "hidden",
        }}
      >
        <Box
          style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}
        >
          <UserAvatar user={author ?? undefined} size="md" />
          <Box style={{ flex: 1, gap: 8, minWidth: 0, overflow: "hidden" }}>
            <Box
              style={{
                flexDirection: "row",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Box
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 4,
                  flex: 1,
                }}
              >
                <Typography level="body-sm" weight={700}>
                  {displayName}
                </Typography>
                {showUsername && author && (
                  <Typography level="body-xs" textColor="muted">
                    ({author.username})
                  </Typography>
                )}
              </Box>
              <Button
                size="sm"
                variant="solid"
                color="neutral"
                onPress={onJump}
              >
                {t("pins.jump")}
              </Button>
            </Box>
            <Typography textColor="muted" level="body-xs">
              {dayjs(message.createdAt).format("M/D/YYYY h:mm A")}
            </Typography>

            {stickers.length > 0 && (
              <Box style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {stickers.map((sticker) => (
                  <Image
                    key={sticker.id}
                    source={{
                      uri: Expression.constructUrl(
                        sticker.id,
                        sticker.animated,
                        sticker.assetHash,
                        128,
                      ),
                    }}
                    style={{ width: 140, height: 140 }}
                    resizeMode="contain"
                  />
                ))}
              </Box>
            )}

            {message.content && !hideInviteUrl && (
              <MarkdownRenderer
                variant="plain"
                textColor="primary"
                spaceId={message.spaceId}
                channelId={message.channelId}
                value={message.content}
              />
            )}

            {message.attachments && message.attachments.length > 0 && (
              <Box style={{ gap: 8 }}>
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

            {showLinkEmbeds && message.embeds && message.embeds.length > 0 && (
              <Box style={{ gap: 8 }}>
                {message.embeds.map((embed, index) => (
                  <NsfwMediaBlur
                    key={index}
                    active={!!embed.nsfw && !isInNsfwChannel}
                  >
                    <MessageEmbed embed={embed} compact />
                  </NsfwMediaBlur>
                ))}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    );
  },
);
