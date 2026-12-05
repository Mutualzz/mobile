import { SheetPage } from "@components/Sheet/SheetPage";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { UserAvatar } from "@components/User/UserAvatar";
import { Twemoji } from "@components/emojis/Twemoji";
import { useAppStore } from "@hooks/useStores";
import { ExpressionType } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

const EMOJI_SIZE = 64;
const STICKER_SIZE = 96;
const SOURCE_AVATAR_SIZE = 28;
const DIVIDER_ALPHA = 55;

const PreviewBody = ({
  media,
  description,
  children,
}: {
  media: ReactNode;
  description: string;
  children?: ReactNode;
}) => {
  const { theme } = useTheme();

  return (
    <SheetPage>
      <View style={styles.body}>
        <View style={styles.row}>
          {media}
          <Typography level="body-sm" textColor="muted" style={styles.text}>
            {description}
          </Typography>
        </View>
        {children ? (
          <>
            <View
              style={[
                styles.divider,
                {
                  backgroundColor: formatColor(theme.colors.neutral, {
                    alpha: DIVIDER_ALPHA,
                    format: "hexa",
                  }),
                },
              ]}
            />
            {children}
          </>
        ) : null}
      </View>
    </SheetPage>
  );
};

export const DefaultEmojiPreviewPage = ({ unicode }: { unicode: string }) => {
  const { t } = useTranslation("chat");
  return (
    <PreviewBody
      media={<Twemoji value={unicode} size={EMOJI_SIZE} />}
      description={t("expressionPreview.defaultEmoji")}
    />
  );
};

export const CustomExpressionPreviewPage = observer(
  ({ expression }: { expression: Expression }) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const author = expression.author;
    const isSticker = expression.type === ExpressionType.Sticker;
    const mediaSize = isSticker ? STICKER_SIZE : EMOJI_SIZE;

    useEffect(() => {
      if (!author) void app.users.resolve(expression.authorId);
    }, [app.users, author, expression.authorId]);

    const description = expression.spaceId
      ? t(
          isSticker
            ? "expressionPreview.stickerFromSpaceBelong"
            : "expressionPreview.emojiFromSpaceBelong",
        )
      : expression.authorId === app.account?.id
        ? t(
            isSticker
              ? "expressionPreview.stickerFromYou"
              : "expressionPreview.emojiFromYou",
          )
        : t(
            isSticker
              ? "expressionPreview.stickerFromUser"
              : "expressionPreview.emojiFromUser",
          );

    return (
      <PreviewBody
        media={
          <Image
            source={{ uri: expression.url }}
            style={{ width: mediaSize, height: mediaSize }}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        }
        description={description}
      >
        {expression.spaceId ? (
          <View style={styles.source}>
            <Typography level="body-sm">
              {t(
                isSticker
                  ? "expressionPreview.stickerFromSpace"
                  : "expressionPreview.emojiFromSpace",
              )}
            </Typography>
            <View style={styles.sourceRow}>
              <SpaceIcon space={expression.space} size="sm" />
              <Typography level="body-sm" weight="bold">
                {expression.space?.name ?? t("privateSpace")}
              </Typography>
            </View>
          </View>
        ) : (
          <View style={styles.source}>
            <Typography level="body-xs" textColor="muted">
              {t(
                isSticker
                  ? "expressionPreview.stickerFromUser"
                  : "expressionPreview.emojiFromUser",
              )}
            </Typography>
            <View style={styles.sourceRow}>
              <UserAvatar user={author} size={SOURCE_AVATAR_SIZE} />
              <Typography level="body-sm" weight="bold">
                {author?.displayName ?? t("unknownUser")}
              </Typography>
            </View>
          </View>
        )}
      </PreviewBody>
    );
  },
);

const styles = StyleSheet.create({
  body: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  text: {
    flex: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  source: {
    gap: 6,
  },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
