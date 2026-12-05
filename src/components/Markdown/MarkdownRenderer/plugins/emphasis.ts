import { wrapDelimited } from "@components/Markdown/MarkdownRenderer/plugins/formatToken";
import {
  BOLD_PATTERN,
  ITALIC_PATTERN,
  ITALIC_UNDERSCORE_PATTERN,
} from "@mutualzz/validators";
import type MarkdownIt from "markdown-it";
import type Token from "markdown-it/lib/token.mjs";

function processEmphasis(tokens: Token[]) {
  for (const token of tokens) {
    if (token.children) processEmphasis(token.children);
  }

  wrapDelimited(tokens, BOLD_PATTERN, "strong", processEmphasis);
  wrapDelimited(tokens, ITALIC_PATTERN, "em", processEmphasis);
  wrapDelimited(tokens, ITALIC_UNDERSCORE_PATTERN, "em", processEmphasis);
}

export const emphasisPlugin = (md: MarkdownIt) => {
  md.core.ruler.after("inline", "emphasis", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processEmphasis(token.children);
      }
    }
  });
};
