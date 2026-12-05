import {
  CustomExpressionPreviewPage,
  DefaultEmojiPreviewPage,
} from "@components/Preview/ExpressionPreviewPages";
import { useSheetPage } from "@hooks/useSheet";
import type { Expression } from "@stores/objects/Expression";
import { useCallback } from "react";

export function useEmojiPreview() {
  const { push } = useSheetPage();

  const openDefaultEmojiPreview = useCallback(
    (name: string, unicode: string) =>
      push(<DefaultEmojiPreviewPage unicode={unicode} />, {
        key: `emoji-preview-${name}-${unicode.codePointAt(0) ?? 0}`,
        title: `:${name}:`,
      }),
    [push],
  );

  const openCustomEmojiPreview = useCallback(
    (expression: Expression) =>
      push(<CustomExpressionPreviewPage expression={expression} />, {
        key: `custom-emoji-preview-${expression.id}`,
        title: `:${expression.name}:`,
      }),
    [push],
  );

  const openStickerPreview = useCallback(
    (sticker: Expression) =>
      push(<CustomExpressionPreviewPage expression={sticker} />, {
        key: `sticker-preview-${sticker.id}`,
        title: sticker.name,
      }),
    [push],
  );

  return {
    openDefaultEmojiPreview,
    openCustomEmojiPreview,
    openStickerPreview,
  };
}
