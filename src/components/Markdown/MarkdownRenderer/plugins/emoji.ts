import { customEmojiRegex } from "@components/Markdown/MarkdownRenderer/plugins/customEmoji";
import { getEmoji } from "@utils/emojis";
import { twemojiFileName } from "@mutualzz/client";
import { TWEMOJI_URL } from "@utils/urls";
import unicodeEmojiRegex from "emojibase-regex";
import shortcodeRegex from "emojibase-regex/shortcode";
import type MarkdownIt from "markdown-it";
import Token from "markdown-it/lib/token.mjs";

const emojiRegex = new RegExp(shortcodeRegex.source, "g");
const looseShortcodeRegex = /:([a-z0-9_+\-\s]{2,}):/gi;
const unicodePattern = new RegExp(unicodeEmojiRegex.source, "g");

const UNICODE_EMOJI_BETWEEN_COLONS =
  /:((?:\p{Extended_Pictographic}|\u200d|\uFE0F)+):/gu;

const findUnicodeEmoji = (value: string) =>
  getEmoji(value) ??
  getEmoji(value.replace(/\uFE0F/g, "")) ??
  getEmoji(`${value}\uFE0F`);

const normalizeUnicodeEmojiColons = (content: string) =>
  content.replace(UNICODE_EMOJI_BETWEEN_COLONS, "$1");

function findCustomEmojiRanges(content: string): [number, number][] {
  const ranges: [number, number][] = [];
  customEmojiRegex.lastIndex = 0;
  let match;
  while ((match = customEmojiRegex.exec(content))) {
    ranges.push([match.index, match.index + match[0].length]);
  }
  return ranges;
}

function isWithinRanges(index: number, ranges: [number, number][]) {
  return ranges.some(([start, end]) => index >= start && index < end);
}

function processEmojiTokens(tokens: Token[]) {
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (token.type !== "text") {
      if (token.children) processEmojiTokens(token.children);
      continue;
    }

    const content = normalizeUnicodeEmojiColons(token.content);
    const customEmojiRanges = findCustomEmojiRanges(content);

    const newTokens: Token[] = [];
    let lastIndex = 0;
    let hasEmoji = false;

    const emojiMatches: {
      start: number;
      end: number;
      emojiData: NonNullable<ReturnType<typeof getEmoji>>;
    }[] = [];

    const overlapsExisting = (start: number, end: number) =>
      emojiMatches.some(
        (existing) => start < existing.end && end > existing.start,
      );

    emojiRegex.lastIndex = 0;
    let match;
    while ((match = emojiRegex.exec(content))) {
      if (match.index > 0 && content[match.index - 1] === "<") {
        continue;
      }
      if (isWithinRanges(match.index, customEmojiRanges)) continue;

      const emojiData = getEmoji(match[0].slice(1, -1));
      if (!emojiData) continue;

      emojiMatches.push({
        start: match.index,
        end: match.index + match[0].length,
        emojiData,
      });
    }

    looseShortcodeRegex.lastIndex = 0;
    while ((match = looseShortcodeRegex.exec(content))) {
      const start = match.index;
      const end = start + match[0].length;
      if (start > 0 && content[start - 1] === "<") continue;
      if (isWithinRanges(start, customEmojiRanges)) continue;
      if (overlapsExisting(start, end)) continue;

      const emojiData = getEmoji(match[1]);
      if (!emojiData) continue;

      emojiMatches.push({ start, end, emojiData });
    }

    unicodePattern.lastIndex = 0;
    while ((match = unicodePattern.exec(content))) {
      const start = match.index;
      const end = start + match[0].length;
      if (isWithinRanges(start, customEmojiRanges)) continue;
      if (overlapsExisting(start, end)) continue;

      const emojiData = findUnicodeEmoji(match[0]);
      if (!emojiData) continue;

      emojiMatches.push({ start, end, emojiData });
    }

    emojiMatches.sort((first, second) => first.start - second.start);

    for (const { start, end, emojiData } of emojiMatches) {
      if (lastIndex < start) {
        const textToken = new Token("text", "", 0);
        textToken.content = content.slice(lastIndex, start);
        textToken.level = token.level;
        newTokens.push(textToken);
      }

      const emojiToken = new Token("emoji", "", 0);
      emojiToken.content = emojiData.emoji;
      emojiToken.attrSet("name", emojiData.shortcodes?.[0] || emojiData.emoji);
      emojiToken.attrSet(
        "url",
        `${TWEMOJI_URL}/${twemojiFileName(emojiData.hexcode)}.svg`,
      );
      emojiToken.attrSet("unicode", emojiData.emoji);
      emojiToken.level = token.level;
      newTokens.push(emojiToken);

      lastIndex = end;
      hasEmoji = true;
    }

    if (!hasEmoji) {
      if (content !== token.content) {
        token.content = content;
      }
      continue;
    }

    if (lastIndex < content.length) {
      const textToken = new Token("text", "", 0);
      textToken.content = content.slice(lastIndex);
      textToken.level = token.level;
      newTokens.push(textToken);
    }

    tokens.splice(i, 1, ...newTokens);
    i += newTokens.length - 1;
  }
}

export const emojiPlugin = (md: MarkdownIt) => {
  md.core.ruler.after("inline", "emoji", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processEmojiTokens(token.children);
      }
    }
  });

  md.renderer.rules.emoji = (tokens, idx) => {
    const token = tokens[idx];

    return `<span class="emoji" data-name="${md.utils.escapeHtml(token.attrGet("name") ?? "")}" data-url="${md.utils.escapeHtml(token.attrGet("url") ?? "")}" data-unicode="${md.utils.escapeHtml(token.attrGet("unicode") ?? "")}">${token.content}</span>`;
  };
};
