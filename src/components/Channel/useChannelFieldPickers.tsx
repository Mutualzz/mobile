import { TimestampPickerPage } from "@components/Expression/TimestampPickerPage";
import { useExpressionPickerPage } from "@components/Expression/ExpressionPicker";
import { useSheetPage } from "@hooks/useSheet";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import type { Expression } from "@stores/objects/Expression";
import type { PickerEmoji, SkinTone } from "@utils/emojis/emojiPickerData";
import { unifiedToEmoji } from "@utils/emojis/unified";
import { getCustomEmojiLabel } from "@utils/expressions";
import { formatTimestampLabel } from "@utils/formatTimestamp";
import {
  shiftEntitiesForEdit,
  type MentionEntity,
} from "@utils/markdown/mentionEntities";
import { replaceRange } from "@utils/markdown/textUtils";
import { useTranslation } from "react-i18next";
import { Keyboard } from "react-native";

interface Selection {
  start: number;
  end: number;
}

interface Options {
  key: string;
  value: string;
  onChange: (next: string) => void;
  selection: Selection;
  onChangeSelection: (next: Selection) => void;
  entities?: MentionEntity[];
  onChangeEntities?: (next: MentionEntity[]) => void;
  spaceId?: Snowflake | null;
}

export const useChannelFieldPickers = ({
  key,
  value,
  onChange,
  selection,
  onChangeSelection,
  entities,
  onChangeEntities,
  spaceId,
}: Options) => {
  const app = useAppStore();
  const page = useSheetPage();
  const openExpressionPicker = useExpressionPickerPage();
  const { t, i18n } = useTranslation("chat");

  const insertText = (insert: string) => {
    const insertStart = Math.min(selection.start, value.length);
    const replaced = replaceRange(value, insertStart, selection.end, insert);
    const caret = insertStart + insert.length;
    if (entities && onChangeEntities)
      onChangeEntities(shiftEntitiesForEdit(entities, value, replaced.text));
    onChange(replaced.text);
    onChangeSelection({ start: caret, end: caret });
  };

  const handleSelectEmoji = (emoji: PickerEmoji, skinTone: SkinTone) => {
    const unified =
      (skinTone && emoji.skinVariations?.[skinTone]?.unified) || emoji.unified;
    insertText(unifiedToEmoji(unified));
  };

  const handleSelectCustomEmoji = (expression: Expression) => {
    const label = getCustomEmojiLabel(
      app.expressions.all,
      expression,
      app.account?.id ?? "",
      spaceId ? app.spaces.get(spaceId)?.members.me : null,
      null,
      app.spaces.all.map((space) => space.id),
    );
    insertText(`:${label}:`);
  };

  const openEmojiPicker = () => {
    Keyboard.dismiss();
    openExpressionPicker(
      key,
      {
        onSelectEmoji: handleSelectEmoji,
        onSelectCustomEmoji: handleSelectCustomEmoji,
        onSelectGif: () => undefined,
        onSelectSticker: () => undefined,
      },
      "emoji",
      { emojiOnly: true },
    );
  };

  const insertTimestamp = (raw: string) => {
    const label = formatTimestampLabel(raw, i18n.language);
    if (!label || !entities || !onChangeEntities) {
      insertText(raw);
      return;
    }
    const insertStart = Math.min(selection.start, value.length);
    const replaced = replaceRange(value, insertStart, selection.end, label);
    const caret = insertStart + label.length;
    onChangeEntities([
      ...shiftEntitiesForEdit(entities, value, replaced.text),
      { start: insertStart, end: caret, type: "timestamp", id: raw },
    ]);
    onChange(replaced.text);
    onChangeSelection({ start: caret, end: caret });
  };

  const openTimestampPicker = () => {
    Keyboard.dismiss();
    page.push(<TimestampPickerPage onInsert={insertTimestamp} />, {
      key: `${key}-timestamp-picker`,
      title: t("composer.timestampPicker"),
    });
  };

  return { openEmojiPicker, openTimestampPicker };
};
