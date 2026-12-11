import { processAnimTokens } from "@mutualzz/client";
import type MarkdownIt from "markdown-it";

export const animPlugin = (markdown: MarkdownIt) => {
  markdown.core.ruler.after("effect", "anim", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processAnimTokens(token.children);
      }
    }
  });
};
