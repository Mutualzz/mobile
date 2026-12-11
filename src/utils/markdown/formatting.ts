import {
  shiftEntitiesForEdit,
  type MentionEntity,
} from "@utils/markdown/mentionEntities";
import type { Selection } from "@utils/markdown/types";

export const FORMAT_WRAPPERS = ["**", "*", "__", "~~", "`", "||"] as const;

export type FormatWrapper = (typeof FORMAT_WRAPPERS)[number];

interface TextEdit {
  start: number;
  end: number;
  insert: string;
}

export interface FormattingResult {
  text: string;
  entities: MentionEntity[];
  selection: Selection;
}

const QUOTE_PREFIX = "> ";

const applyTextEdits = (
  text: string,
  entities: MentionEntity[],
  edits: TextEdit[],
) => {
  let nextText = text;
  let nextEntities = entities;
  const ordered = [...edits].sort(
    (first, second) => second.start - first.start,
  );

  for (const edit of ordered) {
    const editedText =
      nextText.slice(0, edit.start) + edit.insert + nextText.slice(edit.end);
    nextEntities = shiftEntitiesForEdit(nextEntities, nextText, editedText);
    nextText = editedText;
  }

  return { text: nextText, entities: nextEntities };
};

const isWrappedBy = (text: string, selection: Selection, wrapper: string) => {
  const before = text.slice(0, selection.start);
  const after = text.slice(selection.end);
  if (!before.endsWith(wrapper) || !after.startsWith(wrapper)) return false;

  if (wrapper === "*") {
    const isBold = before.endsWith("**") && after.startsWith("**");
    const isBoldItalic = before.endsWith("***") && after.startsWith("***");
    return !isBold || isBoldItalic;
  }

  return true;
};

export const getActiveWrappers = (text: string, selection: Selection) =>
  FORMAT_WRAPPERS.filter((wrapper) => isWrappedBy(text, selection, wrapper));

export const toggleWrapper = (
  text: string,
  entities: MentionEntity[],
  selection: Selection,
  wrapper: FormatWrapper,
): FormattingResult => {
  const length = wrapper.length;

  if (isWrappedBy(text, selection, wrapper)) {
    const result = applyTextEdits(text, entities, [
      { start: selection.start - length, end: selection.start, insert: "" },
      { start: selection.end, end: selection.end + length, insert: "" },
    ]);
    return {
      ...result,
      selection: {
        start: selection.start - length,
        end: selection.end - length,
      },
    };
  }

  const result = applyTextEdits(text, entities, [
    { start: selection.start, end: selection.start, insert: wrapper },
    { start: selection.end, end: selection.end, insert: wrapper },
  ]);
  return {
    ...result,
    selection: { start: selection.start + length, end: selection.end + length },
  };
};

const getLineStarts = (text: string, selection: Selection) => {
  const starts: number[] = [];
  let lineStart = text.lastIndexOf("\n", selection.start - 1) + 1;
  while (lineStart <= selection.end) {
    starts.push(lineStart);
    const nextBreak = text.indexOf("\n", lineStart);
    if (nextBreak === -1 || nextBreak >= selection.end) break;
    lineStart = nextBreak + 1;
  }
  return starts;
};

export const isQuoteActive = (text: string, selection: Selection) =>
  getLineStarts(text, selection).every((lineStart) =>
    text.startsWith(QUOTE_PREFIX, lineStart),
  );

export const toggleQuote = (
  text: string,
  entities: MentionEntity[],
  selection: Selection,
): FormattingResult => {
  const lineStarts = getLineStarts(text, selection);
  const removing = isQuoteActive(text, selection);

  const edits: TextEdit[] = removing
    ? lineStarts.map((lineStart) => ({
        start: lineStart,
        end: lineStart + QUOTE_PREFIX.length,
        insert: "",
      }))
    : lineStarts
        .filter((lineStart) => !text.startsWith(QUOTE_PREFIX, lineStart))
        .map((lineStart) => ({
          start: lineStart,
          end: lineStart,
          insert: QUOTE_PREFIX,
        }));

  const shiftPosition = (position: number) =>
    edits.reduce((shifted, edit) => {
      if (edit.start >= position) return shifted;
      const removed = Math.min(edit.end, position) - edit.start;
      return shifted + edit.insert.length - removed;
    }, position);

  const result = applyTextEdits(text, entities, edits);
  return {
    ...result,
    selection: {
      start: shiftPosition(selection.start),
      end: shiftPosition(selection.end),
    },
  };
};

export const wrapWithTag = (
  text: string,
  entities: MentionEntity[],
  selection: Selection,
  tagName: string,
  value: string,
): FormattingResult => {
  const closeTag = `[/${tagName}]`;
  const openTag = `[${tagName}=${value}]`;
  const openTagPattern = new RegExp(`\\[${tagName}=([^\\]]+)\\]$`, "i");
  const before = text.slice(0, selection.start);
  const after = text.slice(selection.end);
  const openMatch = openTagPattern.exec(before);
  const selectedLength = selection.end - selection.start;

  if (openMatch && after.startsWith(closeTag)) {
    const existingOpenTag = openMatch[0];
    const outerStart = selection.start - existingOpenTag.length;
    const sameValue = openMatch[1].toLowerCase() === value.toLowerCase();

    const result = applyTextEdits(text, entities, [
      {
        start: outerStart,
        end: selection.start,
        insert: sameValue ? "" : openTag,
      },
      {
        start: selection.end,
        end: selection.end + closeTag.length,
        insert: sameValue ? "" : closeTag,
      },
    ]);
    const nextStart = sameValue ? outerStart : outerStart + openTag.length;
    return {
      ...result,
      selection: { start: nextStart, end: nextStart + selectedLength },
    };
  }

  const result = applyTextEdits(text, entities, [
    { start: selection.start, end: selection.start, insert: openTag },
    { start: selection.end, end: selection.end, insert: closeTag },
  ]);
  const nextStart = selection.start + openTag.length;
  return {
    ...result,
    selection: { start: nextStart, end: nextStart + selectedLength },
  };
};

export const getActiveTagValue = (
  text: string,
  selection: Selection,
  tagName: string,
) => {
  const closeTag = `[/${tagName}]`;
  const tagPattern = new RegExp(
    `\\[${tagName}=([^\\]]+)\\]([\\s\\S]*?)\\[\\/${tagName}\\]`,
    "gi",
  );

  let activeValue: string | null = null;
  let match: RegExpExecArray | null;

  while ((match = tagPattern.exec(text))) {
    const contentStart =
      match.index + match[0].length - match[2].length - closeTag.length;
    const contentEnd = contentStart + match[2].length;

    if (selection.start >= contentStart && selection.end <= contentEnd)
      activeValue = match[1];
  }

  return activeValue;
};
