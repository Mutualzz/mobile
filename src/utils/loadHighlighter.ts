import githubDark from "@shikijs/themes/github-dark";
import githubLight from "@shikijs/themes/github-light";
import {
  createHighlighterCore,
  type HighlighterCore,
  type ThemedToken,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { bundledLanguages, type BundledLanguage } from "shiki/langs";

export const CODE_THEMES = {
  dark: "github-dark",
  light: "github-light",
} as const;

export type CodeThemeType = keyof typeof CODE_THEMES;

let highlighterPromise: Promise<HighlighterCore> | null = null;
let readyHighlighter: HighlighterCore | null = null;
const loadingLanguages = new Map<BundledLanguage, Promise<void>>();

const getHighlighter = () => {
  highlighterPromise ??= createHighlighterCore({
    themes: [githubDark, githubLight],
    langs: [],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  }).then((highlighter) => {
    readyHighlighter = highlighter;
    return highlighter;
  });
  return highlighterPromise;
};

export const resolveCodeLanguage = (
  input: string | null | undefined,
): BundledLanguage | null => {
  const name = input?.trim().toLowerCase();
  if (!name || !(name in bundledLanguages)) return null;
  return name as BundledLanguage;
};

const isLanguageLoaded = (
  highlighter: HighlighterCore,
  language: BundledLanguage,
) => highlighter.getLoadedLanguages().includes(language);

const loadCodeLanguage = async (language: BundledLanguage) => {
  const highlighter = await getHighlighter();
  if (isLanguageLoaded(highlighter, language)) return;

  let loading = loadingLanguages.get(language);
  if (!loading) {
    loading = highlighter.loadLanguage(bundledLanguages[language]);
    loadingLanguages.set(language, loading);
  }
  await loading;
};

export const tokenizeCodeSync = (
  code: string,
  language: BundledLanguage,
  themeType: CodeThemeType,
): ThemedToken[][] | null => {
  if (!readyHighlighter || !isLanguageLoaded(readyHighlighter, language)) {
    return null;
  }
  return readyHighlighter.codeToTokensBase(code, {
    lang: language,
    theme: CODE_THEMES[themeType],
  });
};

export const tokenizeCode = async (
  code: string,
  language: BundledLanguage,
  themeType: CodeThemeType,
) => {
  try {
    await loadCodeLanguage(language);
    return tokenizeCodeSync(code, language, themeType);
  } catch {
    return null;
  }
};
