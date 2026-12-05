import { wrapDelimited } from "@components/Markdown/MarkdownRenderer/plugins/formatToken";
import { STRIKETHROUGH_PATTERN } from "@mutualzz/validators";
import type MarkdownIt from "markdown-it";
import type Token from "markdown-it/lib/token.mjs";

function processStrikethrough(tokens: Token[]) {
  for (const token of tokens) {
    if (token.children) processStrikethrough(token.children);
  }

  wrapDelimited(
    tokens,
    STRIKETHROUGH_PATTERN,
    "strikethrough",
    processStrikethrough,
  );
}

export const strikethroughPlugin = (md: MarkdownIt) => {
  md.core.ruler.after("inline", "strikethrough", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processStrikethrough(token.children);
      }
    }
  });
};
