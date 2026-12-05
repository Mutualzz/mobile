import { processTimestampTokens } from "@mutualzz/client";
import type MarkdownIt from "markdown-it";

export const timestampPlugin = (markdown: MarkdownIt) => {
  markdown.core.ruler.after("inline", "timestamp", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processTimestampTokens(token.children);
      }
    }
  });
};
