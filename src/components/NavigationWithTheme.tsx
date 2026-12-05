import { useNativeFontResolver, useTheme } from "@mutualzz/ui-native";
import {
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
  type Theme,
} from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import { observer } from "mobx-react-lite";
import { type PropsWithChildren, useMemo } from "react";

export const NavigationWithTheme = observer(
  ({ children }: PropsWithChildren) => {
    const { theme } = useTheme();
    const fontResolver = useNativeFontResolver();
    const hasWallpaper = Boolean(theme.backgroundImageUrl);

    const navTheme: Theme = useMemo(() => {
      const fontFor = (
        weight: "400" | "500" | "600" | "700",
        fallback: Theme["fonts"]["regular"],
      ): Theme["fonts"]["regular"] => {
        const fontStyle = fontResolver?.(weight);
        if (!fontStyle?.fontFamily) return fallback;
        return { fontFamily: fontStyle.fontFamily, fontWeight: "400" };
      };

      return {
        dark: theme.type === "dark",
        colors: {
          primary: theme.colors.primary,
          background: hasWallpaper ? "transparent" : theme.colors.background,
          card: hasWallpaper ? "transparent" : theme.colors.surface,
          text: theme.typography.colors.primary,
          border: theme.colors.neutral,
          notification: theme.typography.colors.accent,
        },
        fonts: {
          regular: fontFor("400", DefaultTheme.fonts.regular),
          medium: fontFor("500", DefaultTheme.fonts.medium),
          bold: fontFor("600", DefaultTheme.fonts.bold),
          heavy: fontFor("700", DefaultTheme.fonts.heavy),
        },
      };
    }, [theme, hasWallpaper, fontResolver]);

    return (
      <NavigationThemeProvider value={navTheme}>
        <StatusBar style={theme.type === "dark" ? "light" : "dark"} animated />
        {children}
      </NavigationThemeProvider>
    );
  },
);
