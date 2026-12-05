import type MarkdownIt from "markdown-it";

const SMALL_TEXT_PATTERN = /^-#[ \t]+(\S.*)$/;

export const smallTextPlugin = (markdown: MarkdownIt) => {
  markdown.block.ruler.before(
    "list",
    "small_text",
    (state, startLine, _endLine, silent) => {
      if (state.sCount[startLine] - state.blkIndent >= 4) return false;

      const lineStart = state.bMarks[startLine] + state.tShift[startLine];
      const line = state.src.slice(lineStart, state.eMarks[startLine]);
      const match = SMALL_TEXT_PATTERN.exec(line);
      if (!match) return false;
      if (silent) return true;

      state.line = startLine + 1;

      const openToken = state.push("small_open", "small", 1);
      openToken.map = [startLine, state.line];

      const inlineToken = state.push("inline", "", 0);
      inlineToken.content = match[1].trim();
      inlineToken.map = [startLine, state.line];
      inlineToken.children = [];

      state.push("small_close", "small", -1);
      return true;
    },
    { alt: ["paragraph", "reference", "blockquote", "list"] },
  );
};
