import type {
  MarkdownRange,
  MarkdownType,
} from "@expensify/react-native-live-markdown";
import emojiUnicodeRegex from "emojibase-regex";

const EMOJI_UNICODE_SOURCE = emojiUnicodeRegex.source;

type MarkerType =
  | "bold"
  | "italic"
  | "strikethrough"
  | "code"
  | "mention-report"
  | null;

const MARKERS: { symbol: string; type: MarkerType }[] = [
  { symbol: "**", type: "bold" },
  { symbol: "__", type: null },
  { symbol: "~~", type: "strikethrough" },
  { symbol: "`", type: "code" },
  { symbol: "||", type: "mention-report" },
  { symbol: "*", type: "italic" },
  { symbol: "_", type: "italic" },
];

const ESCAPE_PLACEHOLDER = "\uFFFC";

function maskEscapes(value: string): { masked: string; escapes: number[] } {
  "worklet";
  const escapes: number[] = [];
  let index = 0;

  while (index < value.length) {
    const character = value[index];

    if (
      character === "\\" &&
      index + 1 < value.length &&
      (/[!-/:-@[-`{-~]/.test(value[index + 1]) ||
        /^https?:\/\//.test(value.slice(index + 1, index + 9)))
    ) {
      escapes.push(index);
      index += 2;
      continue;
    }

    if (character === "`") {
      let runEnd = index;
      while (value[runEnd] === "`") runEnd++;
      const runLength = runEnd - index;

      let closeStart = value.indexOf("`", runEnd);
      while (closeStart !== -1) {
        let closeEnd = closeStart;
        while (value[closeEnd] === "`") closeEnd++;
        if (closeEnd - closeStart === runLength) break;
        closeStart = value.indexOf("`", closeEnd);
      }

      index = closeStart === -1 ? runEnd : closeStart + runLength;
      continue;
    }

    index++;
  }

  let masked = "";
  let cursor = 0;
  for (const escapeIndex of escapes) {
    masked +=
      value.slice(cursor, escapeIndex) +
      ESCAPE_PLACEHOLDER +
      ESCAPE_PLACEHOLDER;
    cursor = escapeIndex + 2;
  }

  return { masked: masked + value.slice(cursor), escapes };
}

interface AtomicSpan {
  start: number;
  end: number;
  type: MarkdownType;
}

function findAtomicSpans(
  value: string,
  mentionEntities: { start: number; end: number }[],
  customEmojiLabels: string[],
): AtomicSpan[] {
  "worklet";
  const spans: AtomicSpan[] = [];

  if (customEmojiLabels.length > 0) {
    const shortcodeRe = /:([^\s:]+):/g;
    let shortcode: RegExpExecArray | null;
    while ((shortcode = shortcodeRe.exec(value))) {
      if (!customEmojiLabels.includes(shortcode[1])) {
        shortcodeRe.lastIndex = shortcode.index + 1;
        continue;
      }
      spans.push({
        start: shortcode.index,
        end: shortcode.index + shortcode[0].length,
        type: "mention-here",
      });
    }
  }

  const customEmojiRe = /<a?:[^:]+:\d+>/g;
  let m: RegExpExecArray | null;
  while ((m = customEmojiRe.exec(value))) {
    spans.push({ start: m.index, end: m.index + m[0].length, type: "emoji" });
  }

  const linkRe = /https?:\/\/[^\s<>]+/g;
  while ((m = linkRe.exec(value))) {
    spans.push({ start: m.index, end: m.index + m[0].length, type: "link" });
  }

  for (const entity of mentionEntities) {
    spans.push({ start: entity.start, end: entity.end, type: "mention-user" });
  }

  const hereRe = /@everyone|@here/g;
  while ((m = hereRe.exec(value))) {
    spans.push({
      start: m.index,
      end: m.index + m[0].length,
      type: "mention-here",
    });
  }

  const emojiRe = new RegExp(EMOJI_UNICODE_SOURCE, "g");
  while ((m = emojiRe.exec(value))) {
    spans.push({ start: m.index, end: m.index + m[0].length, type: "emoji" });
  }

  spans.sort((a, b) => a.start - b.start);

  const merged: AtomicSpan[] = [];
  for (const span of spans) {
    const prev = merged[merged.length - 1];
    if (prev && span.start < prev.end) continue;
    merged.push(span);
  }

  return merged;
}

function scanTags(
  value: string,
  tagName: string,
  start: number,
  end: number,
  ranges: MarkdownRange[],
) {
  "worklet";
  let i = start;
  const openTag = `[${tagName}=`;
  const closeTag = `[/${tagName}]`;

  while (i < end) {
    if (!value.startsWith(openTag, i)) {
      i += 1;
      continue;
    }

    const closeBracket = value.indexOf("]", i);
    if (closeBracket === -1 || closeBracket >= end) {
      i += 1;
      continue;
    }

    const openEnd = closeBracket + 1;
    const closeAt = value.indexOf(closeTag, openEnd);
    if (closeAt === -1 || closeAt >= end) {
      i = openEnd;
      continue;
    }

    ranges.push({ type: "syntax", start: i, length: openEnd - i });
    ranges.push({ type: "syntax", start: closeAt, length: closeTag.length });
    i = closeAt + closeTag.length;
  }
}

function scanMarkers(
  value: string,
  start: number,
  end: number,
  ranges: MarkdownRange[],
) {
  "worklet";
  const openIndex: Partial<Record<string, number>> = {};
  let i = start;

  while (i < end) {
    let matched: { symbol: string; type: MarkerType } | null = null;
    for (const marker of MARKERS) {
      if (value.startsWith(marker.symbol, i)) {
        matched = marker;
        break;
      }
    }

    if (!matched) {
      i += 1;
      continue;
    }

    const key = matched.symbol;
    const openAt = openIndex[key];

    if (openAt === undefined) {
      const closeIndex = value.indexOf(key, i + key.length);
      if (closeIndex === -1 || closeIndex >= end) {
        i += key.length;
        continue;
      }
      openIndex[key] = i;
      i += key.length;
      continue;
    }

    ranges.push({ type: "syntax", start: openAt, length: key.length });
    if (matched.type) {
      ranges.push({
        type: matched.type,
        start: openAt + key.length,
        length: i - (openAt + key.length),
      });
    }
    ranges.push({ type: "syntax", start: i, length: key.length });

    delete openIndex[key];
    i += key.length;
  }
}

export function liveMarkdownParser(
  rawValue: string,
  mentionEntities: { start: number; end: number }[] = [],
  customEmojiLabels: string[] = [],
): MarkdownRange[] {
  "worklet";
  const { masked: value, escapes } = maskEscapes(rawValue);
  const ranges: MarkdownRange[] = escapes.map((start) => ({
    type: "syntax",
    start,
    length: 1,
  }));
  const atomicSpans = findAtomicSpans(
    value,
    mentionEntities,
    customEmojiLabels,
  );

  for (const span of atomicSpans) {
    ranges.push({
      type: span.type,
      start: span.start,
      length: span.end - span.start,
    });
  }

  let lineStart = 0;
  let atomicIdx = 0;

  for (let i = 0; i <= value.length; i++) {
    if (i !== value.length && value[i] !== "\n") continue;

    const lineEnd = i;
    const line = value.slice(lineStart, lineEnd);

    if (/^-#[ \t]+\S/.test(line)) {
      ranges.push({ type: "syntax", start: lineStart, length: 2 });
    }

    if (line.startsWith("> ")) {
      ranges.push({
        type: "blockquote",
        start: lineStart,
        length: line.length,
      });
    }

    let cursor = lineStart;
    while (
      atomicIdx < atomicSpans.length &&
      atomicSpans[atomicIdx].start < lineEnd
    ) {
      const span = atomicSpans[atomicIdx];
      if (span.start > cursor) scanMarkers(value, cursor, span.start, ranges);
      cursor = Math.max(cursor, span.end);
      if (span.end <= lineEnd) atomicIdx++;
      else break;
    }
    if (cursor < lineEnd) scanMarkers(value, cursor, lineEnd, ranges);

    lineStart = i + 1;
  }

  scanTags(value, "color", 0, value.length, ranges);
  scanTags(value, "effect", 0, value.length, ranges);
  scanTags(value, "anim", 0, value.length, ranges);

  return ranges;
}
