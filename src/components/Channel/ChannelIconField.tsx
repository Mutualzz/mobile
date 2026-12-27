import { Button } from "@components/Button";
import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { ChannelInlineIcon } from "@components/Channel/ChannelInlineIcon";
import type { ChannelIconDraft } from "@components/Channel/useChannelIconDraft";
import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { ChannelType, type Snowflake } from "@mutualzz/types";
import { Box, Typography } from "@mutualzz/ui-native";
import type { Channel } from "@stores/objects/Channel";
import type { Expression } from "@stores/objects/Expression";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Keyboard } from "react-native";
import ImagePicker from "react-native-image-crop-picker";

interface Props {
  spaceId: Snowflake;
  type: ChannelType;
  channel?: Channel;
  draft: ChannelIconDraft;
  disabled?: boolean;
}

const ICON_PREVIEW_SIZE = 48;
const DEFAULT_ICON_SIZE = 32;

export const ChannelIconField = observer(
  ({ spaceId, type, channel, draft, disabled = false }: Props) => {
    const { t } = useTranslation("space");
    const openPicker = useExpressionPickerPage();
    const { change, rounded, select, setRounded } = draft;
    const isCategory = type === ChannelType.Category;
    const canRemove = change
      ? change.type !== "remove"
      : !!channel?.hasCustomIcon;

    const pickImage = () => {
      ImagePicker.openPicker({ mediaType: "photo", cropping: true })
        .then((image) =>
          select({
            type: "image",
            uri: image.path,
            mime: image.mime ?? "image/png",
          }),
        )
        .catch(() => undefined);
    };

    const pickEmoji = () => {
      Keyboard.dismiss();
      openPicker(
        `channel-icon-${channel?.id ?? "new"}`,
        {
          onSelectEmoji: (emoji: PickerEmoji, skinTone: SkinTone) => {
            const unified =
              (skinTone && emoji.skinVariations?.[skinTone]?.unified) ||
              emoji.unified;
            select({
              type: "emoji",
              emojiId: null,
              emojiName: unifiedToEmoji(unified),
            });
          },
          onSelectCustomEmoji: (expression: Expression) =>
            select({
              type: "emoji",
              emojiId: expression.id,
              emojiName: null,
            }),
          onSelectGif: () => undefined,
          onSelectSticker: () => undefined,
          customEmojiFilter: (expression) => expression.spaceId === spaceId,
        },
        "emoji",
        { emojiOnly: true },
      );
    };

    const renderPreview = () => {
      if (change?.type === "image")
        return (
          <Image
            source={{ uri: change.uri }}
            accessibilityIgnoresInvertColors
            contentFit="cover"
            style={{
              width: ICON_PREVIEW_SIZE,
              height: ICON_PREVIEW_SIZE,
              borderRadius: ICON_PREVIEW_SIZE / (rounded ? 2 : 4),
            }}
          />
        );
      if (change?.type === "emoji")
        return (
          <ForumTagEmoji
            emojiId={change.emojiId}
            emojiName={change.emojiName}
            size={ICON_PREVIEW_SIZE}
          />
        );
      if (!change && channel?.hasVisibleIcon)
        return <ChannelInlineIcon channel={channel} size={ICON_PREVIEW_SIZE} />;
      return <ChannelIcon type={type} size={DEFAULT_ICON_SIZE} />;
    };

    return (
      <Box gap={2}>
        <Box gap={0.5}>
          <Typography level="body-sm" weight={500}>
            {isCategory
              ? t("channels.createCategory.icon")
              : t("channels.create.icon")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {isCategory
              ? t("channels.createCategory.iconHint")
              : t("channels.create.iconHint")}
          </Typography>
        </Box>
        <Box flexDirection="row" alignItems="center" gap={3}>
          <Box
            alignItems="center"
            justifyContent="center"
            style={{ width: ICON_PREVIEW_SIZE, height: ICON_PREVIEW_SIZE }}
          >
            {renderPreview()}
          </Box>
          <Box flex={1} flexDirection="row" flexWrap="wrap" gap={2}>
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              disabled={disabled}
              onPress={pickEmoji}
            >
              {t("roles.display.chooseEmoji")}
            </Button>
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              disabled={disabled}
              onPress={pickImage}
            >
              {t("roles.display.uploadIcon")}
            </Button>
            {canRemove ? (
              <Button
                size="sm"
                variant="plain"
                color="danger"
                disabled={disabled}
                onPress={() =>
                  select(channel?.hasCustomIcon ? { type: "remove" } : null)
                }
              >
                {t("channels.removeIcon")}
              </Button>
            ) : null}
          </Box>
        </Box>
        {change?.type === "image" ? (
          <SheetSection>
            <SheetRow
              label={t("channels.create.rounded")}
              switchValue={rounded}
              disabled={disabled}
              onPress={() => setRounded((previous) => !previous)}
            />
          </SheetSection>
        ) : null}
      </Box>
    );
  },
);
