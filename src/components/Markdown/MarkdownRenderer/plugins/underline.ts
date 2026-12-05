import { wrapDelimited } from "@components/Markdown/MarkdownRenderer/plugins/formatToken";
import { UNDERLINE_PATTERN } from "@mutualzz/validators";
import type MarkdownIt from "markdown-it";
import type Token from "markdown-it/lib/token.mjs";

function processUnderline(tokens: Token[]) {
  for (const token of tokens) {
    if (token.children) processUnderline(token.children);
  }

  wrapDelimited(tokens, UNDERLINE_PATTERN, "underline", processUnderline);
}

export const underlinePlugin = (md: MarkdownIt) => {
  md.core.ruler.after("inline", "underline", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processUnderline(token.children);
      }
    }
  });
};
