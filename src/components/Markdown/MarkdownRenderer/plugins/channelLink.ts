import { processChannelLinkTokens } from "@mutualzz/client";
import type MarkdownIt from "markdown-it";

export const channelLinkPlugin = (markdown: MarkdownIt) => {
  markdown.core.ruler.after("inline", "channel_link", (state) => {
    for (const token of state.tokens) {
      if (token.type === "inline" && token.children) {
        processChannelLinkTokens(token.children);
      }
    }
  });
};
