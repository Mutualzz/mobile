import type MarkdownIt from "markdown-it";
import Token from "markdown-it/lib/token.mjs";

const createSpoilerToken = (children: Token[], level: number) => {
  const spoilerToken = new Token("spoiler", "", 0);
  spoilerToken.children = [...children];
  spoilerToken.content = "";
  spoilerToken.level = level;
  spoilerToken.markup = "||";
  return spoilerToken;
};

export const spoilerPlugin = (md: MarkdownIt) => {
  md.core.ruler.after("inline", "spoiler", (state) => {
    for (const blockToken of state.tokens) {
      const children = blockToken.children;
      if (blockToken.type !== "inline" || !children) continue;

      const newChildren: Token[] = [];
      let insideSpoiler = false;
      let spoilerTokens: Token[] = [];

      for (const token of children) {
        if (token.type !== "text" || !token.content.includes("||")) {
          if (insideSpoiler) spoilerTokens.push(token);
          else newChildren.push(token);
          continue;
        }

        const parts = token.content.split("||");
        parts.forEach((part, partIndex) => {
          if (partIndex > 0) {
            if (insideSpoiler) {
              newChildren.push(createSpoilerToken(spoilerTokens, token.level));
              spoilerTokens = [];
            }
            insideSpoiler = !insideSpoiler;
          }

          if (!part) return;
          const partToken = new Token(token.type, token.tag, token.nesting);
          partToken.content = part;
          partToken.level = token.level;
          if (insideSpoiler) spoilerTokens.push(partToken);
          else newChildren.push(partToken);
        });
      }

      if (insideSpoiler && spoilerTokens.length > 0) {
        newChildren.push(
          createSpoilerToken(spoilerTokens, children[0]?.level ?? 0),
        );
      }

      blockToken.children = newChildren;
    }
  });
};
