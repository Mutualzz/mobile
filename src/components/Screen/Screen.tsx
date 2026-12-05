import { Paper } from "@components/Paper";
import { KeyboardForm } from "@components/Keyboard/KeyboardForm";
import { useAppStore } from "@hooks/useStores";
import { resolveWallpaperDivider } from "@mutualzz/ui-core";
import type { PaperProps } from "@mutualzz/ui-native";
import {
  Divider,
  scaledLayoutSize,
  useFontScale,
  useTheme,
} from "@mutualzz/ui-native";
import { observer } from "mobx-react-lite";
import { forwardRef, type PropsWithChildren } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type SafeTop = boolean | number;

export type ScreenKeyboardMode = "none" | "form";

export type ScreenProps = PropsWithChildren<
  PaperProps & {
    fill?: boolean;
    safeTop?: SafeTop;
    safeHorizontal?: boolean;
    /** `form` enables keyboard avoidance for settings/auth-style pages. */
    keyboard?: ScreenKeyboardMode;
  }
>;

function resolveTopInset(safeTop: SafeTop, insetTop: number) {
  if (safeTop === false) return undefined;
  if (safeTop === true) return insetTop;
  return insetTop + safeTop;
}

const ScreenComponent = forwardRef<View, ScreenProps>(
  (
    {
      children,
      style,
      elevation,
      fill = true,
      safeTop = false,
      safeHorizontal = false,
      keyboard = "none",
      ...props
    },
    ref,
  ) => {
    const app = useAppStore();
    const insets = useSafeAreaInsets();
    const topInset = resolveTopInset(safeTop, insets.top);

    const body = (
      <Paper
        ref={ref}
        style={[fill && { flex: 1 }, style]}
        elevation={elevation ?? (app.settings?.preferEmbossed ? 2 : 0)}
        {...props}
      >
        {children}
      </Paper>
    );

    return (
      <View
        style={[
          fill && { flex: 1 },
          topInset != null && { paddingTop: topInset },
          safeHorizontal && {
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}
      >
        {keyboard === "form" ? (
          <KeyboardForm style={{ flex: 1 }}>{body}</KeyboardForm>
        ) : (
          body
        )}
      </View>
    );
  },
);

ScreenComponent.displayName = "Screen";

export const Screen = observer(ScreenComponent);

export type ScreenHeaderProps = PropsWithChildren<
  PaperProps & {
    safeTop?: SafeTop;
    safeTopExtra?: number;
    safeHorizontal?: boolean;
    plain?: boolean;
  }
>;

const ScreenHeaderDivider = observer(() => {
  const { theme } = useTheme();

  if (theme.backgroundImageUrl) {
    return (
      <View
        style={{
          height: 1,
          backgroundColor: resolveWallpaperDivider(theme),
        }}
      />
    );
  }

  return <Divider lineColor="muted" style={{ opacity: 0.25 }} />;
});

const ScreenHeaderComponent = forwardRef<View, ScreenHeaderProps>(
  (
    {
      children,
      style,
      elevation,
      safeTop = false,
      safeTopExtra = 0,
      safeHorizontal = true,
      plain = false,
      variant,
      ...props
    },
    ref,
  ) => {
    const app = useAppStore();
    const insets = useSafeAreaInsets();
    const fontScale = useFontScale();
    const verticalPadding = scaledLayoutSize(plain ? 6 : 12, fontScale, 1.35);
    const topInset = resolveTopInset(safeTop, insets.top);
    const headerTopInset =
      topInset != null ? topInset + safeTopExtra : undefined;

    return (
      <View
        style={
          headerTopInset != null ? { paddingTop: headerTopInset } : undefined
        }
      >
        <Paper
          ref={ref}
          style={[
            {
              paddingTop: verticalPadding,
              paddingLeft: safeHorizontal ? insets.left + 16 : 16,
              paddingRight: safeHorizontal ? insets.right + 16 : 16,
              paddingBottom: verticalPadding,
              minHeight: scaledLayoutSize(52, fontScale, 1.75),
              flexDirection: "row",
              alignItems: "center",
              gap: scaledLayoutSize(10, fontScale, 1.25),
            },
            plain && {
              backgroundColor: "transparent",
              borderWidth: 0,
            },
            style,
          ]}
          variant={plain ? "plain" : variant}
          elevation={
            plain ? 0 : (elevation ?? (app.settings?.preferEmbossed ? 3 : 0))
          }
          {...props}
        >
          {children}
        </Paper>
        {plain && <ScreenHeaderDivider />}
      </View>
    );
  },
);

ScreenHeaderComponent.displayName = "ScreenHeader";

export const ScreenHeader = observer(ScreenHeaderComponent);
