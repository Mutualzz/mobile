import { processEffectTokens } from "@mutualzz/client";
import type MarkdownIt from "markdown-it";

export const effectPlugin = (markdown: MarkdownIt) => {
  markdown.core.ruler.after("color", "effect", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processEffectTokens(token.children);
      }
    }
  });
};
