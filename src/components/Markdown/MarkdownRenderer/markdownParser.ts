import {
  isInlineRole,
  type RendererRole,
} from "@components/Markdown/MarkdownRenderer/MarkdownRenderer.types";
import { brOnEmpty } from "@components/Markdown/MarkdownRenderer/plugins/brOnEmpty";
import { customEmojiPlugin } from "@components/Markdown/MarkdownRenderer/plugins/customEmoji";
import { escapedTextPlugin } from "@components/Markdown/MarkdownRenderer/plugins/escapedText";
import { effectPlugin } from "@components/Markdown/MarkdownRenderer/plugins/effect";
import { animPlugin } from "@components/Markdown/MarkdownRenderer/plugins/anim";
import { emojiPlugin } from "@components/Markdown/MarkdownRenderer/plugins/emoji";
import { emphasisPlugin } from "@components/Markdown/MarkdownRenderer/plugins/emphasis";
import { flattenFormatTokens } from "@components/Markdown/MarkdownRenderer/plugins/formatToken";
import { linkPlugin } from "@components/Markdown/MarkdownRenderer/plugins/links";
import { mentionPlugin } from "@components/Markdown/MarkdownRenderer/plugins/mention";
import { smallTextPlugin } from "@components/Markdown/MarkdownRenderer/plugins/smallText";
import { spoilerPlugin } from "@components/Markdown/MarkdownRenderer/plugins/spoiler";
import { channelLinkPlugin } from "@components/Markdown/MarkdownRenderer/plugins/channelLink";
import { commandMentionPlugin } from "@components/Markdown/MarkdownRenderer/plugins/commandMention";
import { colorPlugin } from "@components/Markdown/MarkdownRenderer/plugins/color";
import { strikethroughPlugin } from "@components/Markdown/MarkdownRenderer/plugins/strikethrough";
import { timestampPlugin } from "@components/Markdown/MarkdownRenderer/plugins/timestamp";
import { underlinePlugin } from "@components/Markdown/MarkdownRenderer/plugins/underline";
import MarkdownIt from "markdown-it";

const createMarkdown = (role: RendererRole) => {
  const isBlockRole = !isInlineRole(role);
  const instance = new MarkdownIt("default", {
    html: false,
    linkify: false,
    typographer: true,
    breaks: true,
  });

  instance.linkify.set({ fuzzyLink: false });

  instance.disable("emphasis");
  instance.disable("strikethrough");
  instance.disable("table");
  instance.disable("hr");
  instance.disable("image");

  if (!isBlockRole) {
    instance.disable([
      "heading",
      "lheading",
      "code",
      "fence",
      "blockquote",
      "list",
      "reference",
      "html_block",
    ]);
  }

  if (role === "label") {
    instance.disable(["newline", "backticks", "link", "autolink"]);
  }

  if (isBlockRole) instance.use(brOnEmpty);
  if (isBlockRole) instance.use(smallTextPlugin);
  if (role !== "label") instance.use(spoilerPlugin);
  instance.use(colorPlugin);
  instance.use(effectPlugin);
  instance.use(animPlugin);
  if (role === "chat" || role === "channel" || role === "preview") {
    instance.use(mentionPlugin);
    instance.use(channelLinkPlugin);
    instance.use(commandMentionPlugin);
  }
  if (role !== "label") instance.use(timestampPlugin);
  instance.use(strikethroughPlugin);
  instance.use(emphasisPlugin);
  instance.use(underlinePlugin);
  if (role !== "label") instance.use(linkPlugin);
  instance.use(emojiPlugin);
  instance.use(customEmojiPlugin);
  instance.use(escapedTextPlugin);

  instance.core.ruler.push("flatten_format", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        token.children = flattenFormatTokens(token.children);
      }
    }
  });

  return instance;
};

const markdownByRole = new Map<RendererRole, MarkdownIt>();

export const getMarkdown = (role: RendererRole) => {
  const existing = markdownByRole.get(role);
  if (existing) return existing;
  const created = createMarkdown(role);
  markdownByRole.set(role, created);
  return created;
};

const collectPlainText = (tokens: any[]): string =>
  tokens
    .map((token) => {
      if (token.children) return collectPlainText(token.children);
      if (token.type === "softbreak" || token.type === "hardbreak") return " ";
      if (token.type === "emoji") return token.attrGet?.("unicode") ?? "";
      if (token.type === "customEmoji") {
        const emojiName = /^<a?:([^:]+):\d+>$/.exec(token.content)?.[1];
        return emojiName ? `:${emojiName}:` : token.content;
      }
      if (token.type.endsWith("_open") || token.type.endsWith("_close"))
        return "";
      return token.content ?? "";
    })
    .join("");

export const markdownToPlainText = (
  value: string | null | undefined,
  role: RendererRole = "label",
) => {
  if (!value) return "";
  try {
    return collectPlainText(getMarkdown(role).parse(value, {})).trim();
  } catch {
    return value;
  }
};
