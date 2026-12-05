import type MarkdownIt from "markdown-it";
import type Token from "markdown-it/lib/token.mjs";

const convertEscapedTokens = (tokens: Token[]) => {
  for (const token of tokens) {
    if (token.type === "text_special") token.type = "text";
    if (token.children) convertEscapedTokens(token.children);
  }
};

export const escapedTextPlugin = (md: MarkdownIt) => {
  md.core.ruler.push("escaped_text", (state) => {
    convertEscapedTokens(state.tokens);
  });
};
