import type { MentionType } from "@mutualzz/types";
import { findMarkdownEscapes, maskMarkdownEscapes } from "@mutualzz/validators";
import type { Expression } from "@stores/objects/Expression";
import type { Selection } from "./types";

export interface ActiveQuery {
  start: number;
  end: number;
  search: string;
}

const MENTION_BREAK = /[\s*_`~|]/;
const COLON_QUERY = /:([^\s:]{1,})$/;
const CUSTOM_EMOJI_MARKDOWN = /<a?:[^:]+:\d+>/g;
const CUSTOM_EMOJI_SHORTCODE = /:([^\s:]+):/g;

export function detectMentionQuery(
  text: string,
  selection: Selection,
): ActiveQuery | null {
  if (selection.start !== selection.end) return null;

  const caret = selection.start;
  let beforeIndex = caret - 1;

  while (beforeIndex >= 0) {
    const char = text[beforeIndex];
    if (char === "@") {
      if (findMarkdownEscapes(text).includes(beforeIndex - 1)) return null;
      const search = text.substring(beforeIndex + 1, caret);
      if (/\s/.test(search)) return null;

      return {
        start: beforeIndex,
        end: caret,
        search,
      };
    }

    if (MENTION_BREAK.test(char)) break;
    beforeIndex--;
  }

  return null;
}

export function detectColonQuery(
  text: string,
  selection: Selection,
): ActiveQuery | null {
  if (selection.start !== selection.end) return null;

  const caret = selection.start;
  const before = maskMarkdownEscapes(text).slice(0, caret);
  const match = COLON_QUERY.exec(before);
  if (!match) return null;

  return {
    start: match.index,
    end: caret,
    search: match[1] ?? "",
  };
}

export function formatMentionMarkdown(type: MentionType, id: string): string {
  if (type === "role") return `<@&${id}>`;
  if (type === "everyone") return "@everyone";
  if (type === "here") return "@here";
  return `<@${id}>`;
}

export function formatCustomEmojiMarkdown(expression: Expression): string {
  const prefix = expression.animated ? "a" : "";
  return `<${prefix}:${expression.name}:${expression.id}>`;
}

export function expandCustomEmojiShortcodes(
  text: string,
  resolve: (name: string) => Expression | null | undefined,
): string {
  CUSTOM_EMOJI_MARKDOWN.lastIndex = 0;
  const excludedRanges: [number, number][] = [];
  let excludedMatch: RegExpExecArray | null;
  while ((excludedMatch = CUSTOM_EMOJI_MARKDOWN.exec(text))) {
    excludedRanges.push([
      excludedMatch.index,
      excludedMatch.index + excludedMatch[0].length,
    ]);
  }

  CUSTOM_EMOJI_SHORTCODE.lastIndex = 0;
  const maskedText = maskMarkdownEscapes(text);
  let result = "";
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = CUSTOM_EMOJI_SHORTCODE.exec(maskedText))) {
    const isExcluded = excludedRanges.some(
      ([start, end]) => match!.index >= start && match!.index < end,
    );
    if (isExcluded) continue;

    const expression = resolve(match[1]);
    if (!expression) continue;

    result += text.slice(lastIndex, match.index);
    result += formatCustomEmojiMarkdown(expression);
    lastIndex = match.index + match[0].length;
  }

  result += text.slice(lastIndex);
  return result;
}

export const MARKDOWN_TAG_NAMES = ["color", "effect", "anim"] as const;

export type MarkdownTagName = (typeof MARKDOWN_TAG_NAMES)[number];

export type TagSuggestionQuery =
  | { stage: "name"; start: number; end: number; query: string }
  | {
      stage: "value";
      start: number;
      end: number;
      tagName: MarkdownTagName;
      query: string;
    };

const CHANNEL_QUERY = /(?:^|[\s*_~|(])#([^\s#*~|`<>@[\]]*)$/;
const TAG_QUERY = /\[([a-z]*)(?:=([^\]\s]*))?$/i;

const isInsideInlineCode = (textBefore: string) =>
  (textBefore.split("`").length - 1) % 2 === 1;

const isInsideCodeBlock = (textBefore: string) =>
  (textBefore.split("```").length - 1) % 2 === 1;

export function detectChannelQuery(
  text: string,
  selection: Selection,
): ActiveQuery | null {
  if (selection.start !== selection.end) return null;

  const caret = selection.start;
  const textBefore = text.slice(0, caret);
  if (isInsideCodeBlock(textBefore)) return null;

  const match = CHANNEL_QUERY.exec(textBefore);
  if (!match) return null;

  const start = caret - match[1].length - 1;
  if (isInsideInlineCode(textBefore.slice(0, start))) return null;

  return { start, end: caret, search: match[1] };
}

const TAG_REST = /^([^\]\s[]*)\]/;

const isCompletedTag = (textAfter: string, value: string | undefined) => {
  const rest = TAG_REST.exec(textAfter);
  if (!rest) return false;
  return value === undefined || `${value}${rest[1]}`.length > 0;
};

export function detectTagQuery(
  text: string,
  selection: Selection,
): TagSuggestionQuery | null {
  if (selection.start !== selection.end) return null;

  const caret = selection.start;
  const textBefore = text.slice(0, caret);
  if (isInsideCodeBlock(textBefore)) return null;

  const match = TAG_QUERY.exec(maskMarkdownEscapes(textBefore));
  if (!match || match.index === undefined) return null;

  const name = match[1].toLowerCase();
  const value = match[2];
  if (isCompletedTag(text.slice(caret), value)) return null;

  if (value === undefined) {
    return { stage: "name", start: match.index, end: caret, query: name };
  }

  const tagName = MARKDOWN_TAG_NAMES.find((candidate) => candidate === name);
  if (!tagName) return null;

  return {
    stage: "value",
    start: match.index,
    end: caret,
    tagName,
    query: value.toLowerCase(),
  };
}
