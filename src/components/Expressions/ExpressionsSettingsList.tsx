import { Button } from "@components/Button";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { EmojiRenamePage } from "@components/Expressions/EmojiRenamePage";
import { SoundEditorPage } from "@components/Expressions/SoundEditorPage";
import { StickerEditorPage } from "@components/Expressions/StickerEditorPage";
import { useExpressionUpload } from "@components/UserSettings/ExpressionUploadPage";
import { useSheet } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import { type APIExpression, ExpressionType } from "@mutualzz/types";
import {
  Box,
  Divider,
  InputDefault,
  Typography,
  useTheme,
} from "@mutualzz/ui-native";
import { EXPRESSION_LIMITS, STICKER_MAX_BYTES } from "@mutualzz/validators";
import type { Expression } from "@stores/objects/Expression";
import type { Space } from "@stores/objects/Space";
import { useExpressionThumbnailStyle } from "@utils/accessibilityLayout";
import { soundPreview, usePreviewingId } from "@utils/soundPreview";
import { useQuery } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { observer } from "mobx-react-lite";
import {
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlayIcon,
  StopIcon,
  TrashIcon,
} from "phosphor-react-native";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, InteractionManager, StyleSheet } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

const STICKER_PREVIEW_SIZE = 48;

const TYPE_TEXT = {
  [ExpressionType.Emoji]: {
    limitKey: "emoji",
    formats: "expressions.emojiFormatsMobile",
    upload: "expressions.uploadEmoji",
    empty: "expressions.noEmojis",
    title: "expressions.emojis",
    animatedTitle: "expressions.animatedEmojis",
  },
  [ExpressionType.Sticker]: {
    limitKey: "sticker",
    formats: "expressions.stickerFormatsMobile",
    upload: "expressions.uploadSticker",
    empty: "expressions.noStickers",
    title: "expressions.stickers",
    animatedTitle: "expressions.animatedStickers",
  },
  [ExpressionType.Sound]: {
    limitKey: "sound",
    formats: "expressions.soundFormats",
    upload: "expressions.uploadSound",
    empty: "expressions.noSounds",
    title: "expressions.sounds",
    animatedTitle: "expressions.sounds",
  },
} as const;

interface RowProps {
  expression: Expression;
  space?: Space;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
}

const ExpressionRow = observer(
  ({ expression, space, canEdit, canDelete, onEdit }: RowProps) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const thumbnailStyle = useExpressionThumbnailStyle();
    const previewingId = usePreviewingId();
    const isSound = expression.type === ExpressionType.Sound;
    const isSticker = expression.type === ExpressionType.Sticker;
    const previewing = previewingId === expression.id;
    const author = space ? app.users.get(expression.authorId) : null;
    const label =
      expression.type === ExpressionType.Emoji
        ? `:${expression.name}:`
        : expression.name;
    const hasEmoji = Boolean(expression.emojiId || expression.emojiName);

    return (
      <Paper variant="plain" p={3} gap={3} style={styles.row}>
        {isSound ? (
          <IconButton
            padding={8}
            variant="soft"
            accessibilityLabel={
              previewing
                ? t("expressions.stopPreview")
                : t("expressions.playPreview")
            }
            onPress={() =>
              soundPreview.toggle({
                id: expression.id,
                uri: expression.soundUrl,
                volume: expression.volume,
              })
            }
          >
            {previewing ? (
              <StopIcon size={16} weight="fill" />
            ) : (
              <PlayIcon size={16} weight="fill" />
            )}
          </IconButton>
        ) : (
          <Image
            source={{ uri: expression.url }}
            style={isSticker ? styles.stickerPreview : thumbnailStyle}
            resizeMode="contain"
          />
        )}
        <Box gap={0.5} style={styles.rowText}>
          <Box gap={1.5} style={styles.nameLine}>
            {isSound && hasEmoji && (
              <ForumTagEmoji
                emojiId={expression.emojiId}
                emojiName={expression.emojiName}
                size={16}
              />
            )}
            <Typography
              level="body-sm"
              weight={600}
              truncate="single"
              style={styles.shrink}
            >
              {label}
            </Typography>
          </Box>
          {isSticker && expression.description && (
            <Typography level="body-xs" textColor="muted" truncate="single">
              {expression.description}
            </Typography>
          )}
          {isSound && expression.durationMs && (
            <Typography level="body-xs" textColor="muted">
              {t("expressions.soundLength", {
                seconds: (expression.durationMs / 1000).toFixed(1),
              })}
            </Typography>
          )}
          {author && (
            <Typography level="body-xs" textColor="muted" truncate="single">
              {t("expressions.uploadedBy", { name: author.displayName })}
            </Typography>
          )}
        </Box>
        {canEdit && (
          <IconButton
            padding={6}
            size={16}
            variant="soft"
            onPress={onEdit}
            accessibilityLabel={t("expressions.edit")}
          >
            <PencilSimpleIcon weight="fill" />
          </IconButton>
        )}
        {canDelete && (
          <IconButton
            padding={6}
            size={16}
            color="danger"
            variant="soft"
            onPress={() => void expression.delete()}
            accessibilityLabel={t("expressions.deleteNamed", {
              name: expression.name,
            })}
          >
            <TrashIcon weight="fill" />
          </IconButton>
        )}
      </Paper>
    );
  },
);

interface SectionProps {
  title: string;
  expressions: Expression[];
  space?: Space;
  canEdit: (expression: Expression) => boolean;
  canDelete: (expression: Expression) => boolean;
  onEdit: (expression: Expression) => void;
}

const ExpressionSection = observer(
  ({ title, expressions, space, canEdit, canDelete, onEdit }: SectionProps) => {
    if (expressions.length === 0) return null;

    return (
      <Paper p={3} gap={2} style={styles.section}>
        <Typography level="body-md" weight={700}>
          {title} — {expressions.length}
        </Typography>
        <Divider lineColor="muted" />
        <Box gap={2}>
          {expressions.map((expression) => (
            <ExpressionRow
              key={expression.id}
              expression={expression}
              space={space}
              canEdit={canEdit(expression)}
              canDelete={canDelete(expression)}
              onEdit={() => onEdit(expression)}
            />
          ))}
        </Box>
      </Paper>
    );
  },
);

interface Props {
  type: ExpressionType;
  space?: Space;
}

export const ExpressionsSettingsList = observer(({ type, space }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const { show } = useSheet();
  const [search, setSearch] = useState("");
  const text = TYPE_TEXT[type as keyof typeof TYPE_TEXT];
  const limit = EXPRESSION_LIMITS[text.limitKey];
  const uploadEmoji = useExpressionUpload(ExpressionType.Emoji, space?.id);
  const accountId = app.account?.id;

  useQuery({
    queryKey: ["soundboard-sounds", space?.id ?? "@me"],
    enabled: type === ExpressionType.Sound,
    queryFn: async () => {
      const sounds = await app.rest.get<APIExpression[]>(
        "/soundboard/sounds",
        space ? { spaceId: space.id } : undefined,
      );
      app.expressions.addAll(sounds);
      return sounds;
    },
  });

  useEffect(() => () => soundPreview.stop(), []);

  const owned = (
    space
      ? Array.from(space.expressions.values()).filter(
          (expression) => expression.spaceId === space.id,
        )
      : app.expressions.nonSpaces.filter(
          (expression) =>
            !expression.spaceId && expression.authorId === accountId,
        )
  ).filter((expression) => expression.type === type);

  const query = search.trim().toLowerCase();
  const visible = owned
    .filter(
      (expression) => !query || expression.name.toLowerCase().includes(query),
    )
    .sort((first, second) => first.name.localeCompare(second.name));

  const canManage =
    !space || (space.members.me?.hasPermission("ManageExpressions") ?? false);
  const canUpload =
    !space ||
    (space.members.me?.hasAnyPermission([
      "ManageExpressions",
      "CreateExpressions",
    ]) ??
      false);
  const isAuthor = (expression: Expression) =>
    expression.authorId === accountId;
  const canEdit = (expression: Expression) =>
    canManage || (isAuthor(expression) && canUpload);
  const canDelete = (expression: Expression) =>
    canManage || isAuthor(expression);

  const openPage = useCallback(
    (content: React.ReactNode, key: string, title: string) =>
      InteractionManager.runAfterInteractions(() =>
        show(content, { key, title }),
      ),
    [show],
  );

  const handleEdit = (expression: Expression) => {
    if (expression.type === ExpressionType.Sound)
      openPage(
        <SoundEditorPage sound={expression} />,
        "sound-editor",
        t("expressions.editSoundTitle"),
      );
    else if (expression.type === ExpressionType.Sticker)
      openPage(
        <StickerEditorPage sticker={expression} />,
        "sticker-editor",
        t("expressions.editStickerTitle"),
      );
    else
      openPage(
        <EmojiRenamePage emoji={expression} />,
        "emoji-rename",
        t("expressions.edit"),
      );
  };

  const uploadSticker = async () => {
    let image: Awaited<ReturnType<typeof ImagePicker.openPicker>>;
    try {
      image = await ImagePicker.openPicker({
        mediaType: "photo",
        cropping: false,
      });
    } catch {
      return;
    }
    if (image.size > STICKER_MAX_BYTES) {
      app.toasts.error(t("expressions.stickerTooLarge"));
      return;
    }
    openPage(
      <StickerEditorPage
        file={{
          uri: image.path,
          mimeType: image.mime ?? "image/png",
          fileName:
            image.filename ?? image.path.split("/").pop() ?? "sticker.png",
        }}
        spaceId={space?.id}
      />,
      "sticker-editor",
      t("expressions.uploadStickerTitle"),
    );
  };

  const uploadSound = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["audio/mpeg", "audio/ogg", "application/ogg"],
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    openPage(
      <SoundEditorPage
        file={{
          uri: asset.uri,
          mimeType: asset.mimeType ?? "audio/mpeg",
          fileName: asset.name,
          size: asset.size ?? null,
        }}
        spaceId={space?.id}
      />,
      "sound-editor",
      t("expressions.uploadSoundTitle"),
    );
  };

  const handleUpload = () => {
    if (type === ExpressionType.Sound) void uploadSound();
    else if (type === ExpressionType.Sticker) void uploadSticker();
    else void uploadEmoji();
  };

  const sectionProps = { space, canEdit, canDelete, onEdit: handleEdit };
  const sections =
    type === ExpressionType.Sound
      ? [{ title: t(text.title), expressions: visible }]
      : [
          {
            title: t(text.title),
            expressions: visible.filter((expression) => !expression.animated),
          },
          {
            title: t(text.animatedTitle),
            expressions: visible.filter((expression) => expression.animated),
          },
        ];

  return (
    <Box gap={4} style={styles.shrinkable}>
      <Box gap={2} style={styles.toolbar}>
        <Box style={styles.search}>
          <InputDefault
            value={search}
            onChangeText={setSearch}
            placeholder={t("expressions.searchPlaceholder")}
            accessibilityLabel={t("expressions.searchPlaceholder")}
            autoCapitalize="none"
            returnKeyType="search"
            startDecorator={
              <MagnifyingGlassIcon
                size={16}
                color={theme.typography.colors.muted}
              />
            }
          />
        </Box>
        {canUpload && (
          <Button
            color="primary"
            disabled={owned.length >= limit}
            onPress={handleUpload}
          >
            {t("expressions.upload")}
          </Button>
        )}
      </Box>
      <Typography level="body-xs" textColor="muted">
        {t(text.formats)}{" "}
        {t("expressions.usage", { used: owned.length, limit })}
      </Typography>

      {sections.map((section) => (
        <ExpressionSection
          key={section.title}
          title={section.title}
          expressions={section.expressions}
          {...sectionProps}
        />
      ))}

      {visible.length === 0 && (
        <Paper p={6} style={styles.empty}>
          <Typography level="body-sm" textColor="muted">
            {query ? t("expressions.noMatch") : t(text.empty)}
          </Typography>
        </Paper>
      )}
    </Box>
  );
});

const styles = StyleSheet.create({
  shrinkable: {
    minWidth: 0,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
  },
  search: {
    flex: 1,
  },
  section: {
    borderRadius: 12,
    minWidth: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    minWidth: 0,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  nameLine: {
    flexDirection: "row",
    alignItems: "center",
  },
  shrink: {
    flexShrink: 1,
  },
  stickerPreview: {
    width: STICKER_PREVIEW_SIZE,
    height: STICKER_PREVIEW_SIZE,
  },
  empty: {
    alignItems: "center",
    borderRadius: 12,
  },
});
