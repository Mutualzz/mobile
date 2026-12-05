import { ThemeProvider as EmotionThemeProvider } from "@emotion/react";
import type { TypographyLevelObj } from "@mutualzz/ui-core";
import { ThemeContext } from "@mutualzz/ui-native";
import { getChatFontScale, subscribeChatFontScale } from "@utils/chatFontScale";
import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";

const ABSOLUTE_LINE_HEIGHT_MIN = 4;

const ChatFontScaleContext = createContext(1);

export const useChatFontScale = () => useContext(ChatFontScaleContext);

const scaleLevel = (
  level: TypographyLevelObj,
  scale: number,
): TypographyLevelObj => ({
  ...level,
  fontSize: level.fontSize * scale,
  lineHeight:
    typeof level.lineHeight === "number" &&
    level.lineHeight >= ABSOLUTE_LINE_HEIGHT_MIN
      ? level.lineHeight * scale
      : level.lineHeight,
});

export const ChatFontScaleProvider = ({ children }: PropsWithChildren) => {
  const parentContext = useContext(ThemeContext);
  const chatFontScale = useSyncExternalStore(
    subscribeChatFontScale,
    getChatFontScale,
    getChatFontScale,
  );

  const scaledContext = useMemo(() => {
    if (chatFontScale === 1) return parentContext;

    const { theme } = parentContext;
    const levels = Object.fromEntries(
      Object.entries(theme.typography.levels).map(([name, level]) => [
        name,
        scaleLevel(level, chatFontScale),
      ]),
    ) as typeof theme.typography.levels;

    return {
      ...parentContext,
      theme: { ...theme, typography: { ...theme.typography, levels } },
    };
  }, [parentContext, chatFontScale]);

  if (scaledContext === parentContext)
    return (
      <ChatFontScaleContext.Provider value={1}>
        {children}
      </ChatFontScaleContext.Provider>
    );

  return (
    <ChatFontScaleContext.Provider value={chatFontScale}>
      <ThemeContext.Provider value={scaledContext}>
        <EmotionThemeProvider theme={scaledContext.theme}>
          {children}
        </EmotionThemeProvider>
      </ThemeContext.Provider>
    </ChatFontScaleContext.Provider>
  );
};
