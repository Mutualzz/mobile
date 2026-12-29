import { processCommandMentionTokens } from "@mutualzz/client";
import type MarkdownIt from "markdown-it";

export const commandMentionPlugin = (markdown: MarkdownIt) => {
  markdown.core.ruler.after("inline", "command_mention", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processCommandMentionTokens(token.children);
      }
    }
  });
};
