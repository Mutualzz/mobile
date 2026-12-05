import { formatColor } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import { Canvas, LinearGradient, Rect, vec } from "@shopify/react-native-skia";
import { useState, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { UserDisplayName } from "@components/User/UserDisplayName";
import type { APIDisplayNameStyle } from "@mutualzz/types";

const ACCENT_ALPHA = 35;
const NEUTRAL_ALPHA = 5;
const PRESSED_ALPHA = 6;

interface SettingsIdentityCardProps {
  icon: ReactNode;
  title: string;
  titleNameStyle?: APIDisplayNameStyle | null;
  titleUserId?: string | null;
  subtitle?: string;
  accentColor?: string | null;
  accessibilityLabel?: string;
  onPress?: () => void;
}

export function SettingsIdentityCard({
  icon,
  title,
  titleNameStyle,
  titleUserId,
  subtitle,
  accentColor,
  accessibilityLabel,
  onPress,
}: SettingsIdentityCardProps) {
  const { theme } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      current.width === width && current.height === height
        ? current
        : { width, height },
    );
  };

  const neutralFill = formatColor(theme.typography.colors.primary, {
    alpha: NEUTRAL_ALPHA,
    format: "hexa",
  });
  const pressedFill = formatColor(theme.typography.colors.primary, {
    alpha: PRESSED_ALPHA,
    format: "hexa",
  });

  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={
        accessibilityLabel ?? [title, subtitle].filter(Boolean).join(", ")
      }
      disabled={!onPress}
      onPress={onPress}
      onLayout={handleLayout}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: accentColor ? undefined : neutralFill },
        pressed ? { backgroundColor: pressedFill } : null,
      ]}
    >
      {accentColor && size.width > 0 ? (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Rect x={0} y={0} width={size.width} height={size.height}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(size.width * 0.75, size.height)}
              colors={[
                formatColor(accentColor, {
                  alpha: ACCENT_ALPHA,
                  format: "hexa",
                }),
                "transparent",
              ]}
            />
          </Rect>
        </Canvas>
      ) : null}
      {icon}
      <View style={styles.text}>
        <UserDisplayName
          userId={titleUserId}
          nameStyle={titleNameStyle}
          level="body-md"
          weight={700}
          truncate="single"
        >
          {title}
        </UserDisplayName>
        {subtitle ? (
          <Typography level="body-xs" textColor="muted" truncate="single">
            {subtitle}
          </Typography>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 10,
    overflow: "hidden",
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
});
