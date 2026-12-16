import { UnicodeEmoji } from "@components/emojis/UnicodeEmoji";
import { SheetPage } from "@components/Sheet/SheetPage";
import { SheetRow } from "@components/Sheet/SheetRow";
import { SheetSection } from "@components/Sheet/SheetSection";
import { useAppStore } from "@hooks/useStores";
import { Box } from "@mutualzz/ui-native";
import type { Expression } from "@stores/objects/Expression";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import { StarIcon } from "phosphor-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

const STICKER_PREVIEW_SIZE = 120;
const EMOJI_PREVIEW_SIZE = 72;

const FavoriteActionsPage = observer(
  ({
    preview,
    favorite,
    onToggleFavorite,
  }: {
    preview: ReactNode;
    favorite: boolean;
    onToggleFavorite: () => void;
  }) => {
    const { t } = useTranslation("chat");

    return (
      <SheetPage>
        <Box style={{ alignItems: "center" }} py={2}>
          {preview}
        </Box>
        <SheetSection>
          <SheetRow
            label={favorite ? t("favorites.remove") : t("favorites.add")}
            icon={StarIcon}
            iconWeight={favorite ? "fill" : "regular"}
            onPress={onToggleFavorite}
          />
        </SheetSection>
      </SheetPage>
    );
  },
);

const ExpressionImage = ({
  expression,
  size,
}: {
  expression: Expression;
  size: number;
}) => (
  <Image
    source={{ uri: expression.url }}
    style={{ width: size, height: size }}
    contentFit="contain"
    cachePolicy="memory-disk"
  />
);

export const StickerActionsPage = observer(
  ({ sticker }: { sticker: Expression }) => {
    const app = useAppStore();

    return (
      <FavoriteActionsPage
        preview={
          <ExpressionImage expression={sticker} size={STICKER_PREVIEW_SIZE} />
        }
        favorite={app.settings?.isFavoriteSticker(sticker.id) ?? false}
        onToggleFavorite={() => app.settings?.toggleFavoriteSticker(sticker.id)}
      />
    );
  },
);

export type EmojiActionsTarget =
  | { kind: "standard"; emoji: PickerEmoji; skinTone: SkinTone }
  | { kind: "custom"; emoji: Expression };

export const emojiActionsTitle = (target: EmojiActionsTarget) =>
  target.kind === "custom" ? `:${target.emoji.name}:` : target.emoji.name;

export const EmojiActionsPage = observer(
  ({ target }: { target: EmojiActionsTarget }) => {
    const app = useAppStore();

    if (target.kind === "custom") {
      const favoriteKey = `custom:${target.emoji.id}`;
      return (
        <FavoriteActionsPage
          preview={
            <ExpressionImage
              expression={target.emoji}
              size={EMOJI_PREVIEW_SIZE}
            />
          }
          favorite={app.settings?.isFavoriteEmoji(favoriteKey) ?? false}
          onToggleFavorite={() =>
            app.settings?.toggleFavoriteEmoji(favoriteKey)
          }
        />
      );
    }

    const { emoji } = target;
    const tone = emoji.hasSkinTones ? target.skinTone : null;
    const unified =
      (tone && emoji.skinVariations?.[tone]?.unified) || emoji.unified;

    return (
      <FavoriteActionsPage
        preview={
          <UnicodeEmoji
            value={unifiedToEmoji(unified)}
            size={EMOJI_PREVIEW_SIZE}
          />
        }
        favorite={app.settings?.isFavoriteEmoji(emoji.unified, tone) ?? false}
        onToggleFavorite={() =>
          app.settings?.toggleFavoriteEmoji(emoji.unified, tone)
        }
      />
    );
  },
);
