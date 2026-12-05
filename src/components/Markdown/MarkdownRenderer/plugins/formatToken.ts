import Token from "markdown-it/lib/token.mjs";

const TOKEN_PLACEHOLDER = "￼";
const BREAK_TYPES = new Set(["softbreak", "hardbreak"]);

const FLAT_FORMAT_TYPES: Record<string, string> = {
  strong: "strong",
  em: "em",
  underline: "underline",
  strikethrough: "s",
  spoiler: "spoiler",
};

interface Piece {
  token: Token;
  start: number;
  end: number;
}

const toVirtualText = (token: Token) => {
  if (token.type === "text") return token.content;
  return BREAK_TYPES.has(token.type) ? "\n" : TOKEN_PLACEHOLDER;
};

const createTextToken = (content: string, level: number) => {
  const textToken = new Token("text", "", 0);
  textToken.content = content;
  textToken.level = level;
  return textToken;
};

const slicePieces = (pieces: Piece[], start: number, end: number) =>
  pieces.flatMap((piece) => {
    const pieceStart = Math.max(start, piece.start);
    const pieceEnd = Math.min(end, piece.end);
    if (pieceStart >= pieceEnd) return [];
    if (piece.token.type !== "text") return [piece.token];

    return [
      createTextToken(
        piece.token.content.slice(
          pieceStart - piece.start,
          pieceEnd - piece.start,
        ),
        piece.token.level,
      ),
    ];
  });

const isBalanced = (tokens: Token[]) => {
  let depth = 0;
  for (const token of tokens) {
    depth += token.nesting;
    if (depth < 0) return false;
  }
  return depth === 0;
};

export const wrapDelimited = (
  tokens: Token[],
  pattern: RegExp,
  type: string,
  processChildren: (children: Token[]) => void,
) => {
  const pieces: Piece[] = [];
  let virtualText = "";
  for (const token of tokens) {
    const start = virtualText.length;
    virtualText += toVirtualText(token);
    pieces.push({ token, start, end: virtualText.length });
  }

  const wrapped: Token[] = [];
  let lastIndex = 0;

  for (const match of virtualText.matchAll(pattern)) {
    const matchIndex = match.index ?? 0;
    const matchEnd = matchIndex + match[0].length;
    const markerLength = (match[0].length - match[1].length) / 2;
    const children = slicePieces(
      pieces,
      matchIndex + markerLength,
      matchEnd - markerLength,
    );
    if (!isBalanced(children)) continue;

    processChildren(children);

    const formatToken = new Token(type, "", 0);
    formatToken.content = match[1];
    formatToken.level = children[0]?.level ?? 0;
    formatToken.children = children;

    wrapped.push(...slicePieces(pieces, lastIndex, matchIndex), formatToken);
    lastIndex = matchEnd;
  }

  if (wrapped.length === 0) return;

  wrapped.push(...slicePieces(pieces, lastIndex, virtualText.length));
  tokens.splice(0, tokens.length, ...wrapped);
};

export const flattenFormatTokens = (tokens: Token[]): Token[] =>
  tokens.flatMap((token) => {
    const flatType = FLAT_FORMAT_TYPES[token.type];
    if (!flatType || !token.children) return [token];

    const openToken = new Token(`${flatType}_open`, "", 1);
    openToken.level = token.level;
    const closeToken = new Token(`${flatType}_close`, "", -1);
    closeToken.level = token.level;

    return [openToken, ...flattenFormatTokens(token.children), closeToken];
  });
