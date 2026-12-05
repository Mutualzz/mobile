import {
  ThemeProvider as EmotionThemeProvider,
  type Theme,
} from "@emotion/react";
import { ThemeContext } from "@mutualzz/ui-native";
import { useMemo, type PropsWithChildren } from "react";

interface Props extends PropsWithChildren {
  theme: Theme;
}

const ignoreThemeChange = () => undefined;

export const ScopedTheme = ({ theme, children }: Props) => {
  const value = useMemo(
    () => ({ theme, type: theme.type, changeTheme: ignoreThemeChange }),
    [theme],
  );

  return (
    <ThemeContext.Provider value={value}>
      <EmotionThemeProvider theme={theme}>{children}</EmotionThemeProvider>
    </ThemeContext.Provider>
  );
};
