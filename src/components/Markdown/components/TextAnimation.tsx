import { TextEffect } from "@components/Markdown/components/TextEffect";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import type { MarkdownTextAnimation } from "@mutualzz/types";
import {
  type ColorLike,
  normalizeTypography,
  type TypographyColor,
  type TypographyLevel,
} from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-native";
import {
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useEffect,
} from "react";
import { StyleSheet, View, type StyleProp, type TextStyle } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const MAX_ANIMATED_LETTERS = 120;

const ANIMATION_TIMING: Record<
  MarkdownTextAnimation,
  { durationMs: number; stepMs: number }
> = {
  wave: { durationMs: 1200, stepMs: 80 },
  bounce: { durationMs: 1000, stepMs: 60 },
  shake: { durationMs: 300, stepMs: -70 },
  jelly: { durationMs: 1000, stepMs: 50 },
  pulse: { durationMs: 1300, stepMs: 0 },
};

interface TextProps {
  level?: TypographyLevel;
  textColor?: TypographyColor | ColorLike | "inherit";
  weight?: "bold" | 700;
  style?: StyleProp<TextStyle>;
}

type AnimationUnit =
  | { kind: "letter"; text: string; textProps: TextProps }
  | { kind: "space"; text: string; textProps: TextProps }
  | { kind: "break" }
  | { kind: "element"; node: ReactElement }
  | { kind: "nested"; node: ReactElement };

const ZERO_WIDTH_JOINER = 0x200d;

const isJoiningCharacter = (character: string) => {
  const codePoint = character.codePointAt(0) ?? 0;
  return (
    (codePoint >= 0x0300 && codePoint <= 0x036f) ||
    codePoint === ZERO_WIDTH_JOINER ||
    codePoint === 0xfe0e ||
    codePoint === 0xfe0f
  );
};

const splitLetters = (text: string) => {
  const letters: string[] = [];
  let joinNext = false;
  for (const character of Array.from(text)) {
    const joins = isJoiningCharacter(character);
    if ((joins || joinNext) && letters.length > 0) {
      letters[letters.length - 1] += character;
    } else {
      letters.push(character);
    }
    joinNext = character.codePointAt(0) === ZERO_WIDTH_JOINER;
  }
  return letters;
};

const mergeTextProps = (outer: TextProps, inner: TextProps): TextProps => ({
  level: inner.level ?? outer.level,
  textColor: inner.textColor ?? outer.textColor,
  weight: inner.weight ?? outer.weight,
  style: [outer.style, inner.style],
});

const collectUnits = (
  nodes: ReactNode,
  textProps: TextProps,
  units: AnimationUnit[],
  animation: MarkdownTextAnimation,
) => {
  const list = Array.isArray(nodes) ? nodes : [nodes];
  for (const node of list) {
    if (node === null || node === undefined || typeof node === "boolean") {
      continue;
    }
    if (typeof node === "string" || typeof node === "number") {
      for (const part of String(node).split(/(\n|[^\S\n]+)/)) {
        if (part.length === 0) continue;
        if (part === "\n") units.push({ kind: "break" });
        else if (/^\s+$/.test(part)) {
          units.push({ kind: "space", text: part, textProps });
        } else {
          for (const letter of splitLetters(part)) {
            units.push({ kind: "letter", text: letter, textProps });
          }
        }
      }
      continue;
    }
    if (Array.isArray(node)) {
      collectUnits(node, textProps, units, animation);
      continue;
    }
    if (!isValidElement(node)) continue;
    if (node.type === Typography) {
      const elementProps = node.props as TextProps & { children?: ReactNode };
      collectUnits(
        elementProps.children,
        mergeTextProps(textProps, elementProps),
        units,
        animation,
      );
      continue;
    }
    if (node.type === TextEffect) {
      const effectProps = node.props as TextProps & { children?: ReactNode };
      units.push({
        kind: "nested",
        node: cloneElement(
          node as ReactElement<{ children?: ReactNode }>,
          undefined,
          <TextAnimation
            animation={animation}
            level={effectProps.level}
            textColor={effectProps.textColor}
            weight={effectProps.weight}
            style={effectProps.style}
          >
            {effectProps.children}
          </TextAnimation>,
        ),
      });
      continue;
    }
    units.push({ kind: "element", node });
  }
};

const toPlainText = (units: AnimationUnit[]) =>
  units
    .map((unit) =>
      unit.kind === "letter" || unit.kind === "space"
        ? unit.text
        : unit.kind === "break"
          ? "\n"
          : "",
    )
    .join("");

const useUnitStyle = (
  progress: SharedValue<number>,
  animation: MarkdownTextAnimation,
  phaseOffset: number,
  fontSize: number,
) =>
  useAnimatedStyle(() => {
    const phase = (((progress.value - phaseOffset) % 1) + 1) % 1;

    switch (animation) {
      case "wave":
        return {
          transform: [
            {
              translateY:
                -0.2 * fontSize * ((1 - Math.cos(2 * Math.PI * phase)) / 2),
            },
          ],
        };
      case "bounce":
        return {
          transform: [
            {
              translateY:
                phase < 0.6
                  ? -0.14 * fontSize * Math.sin((Math.PI * phase) / 0.6)
                  : 0,
            },
          ],
        };
      case "shake": {
        const stops = [0, 0.2, 0.4, 0.6, 0.8, 1];
        return {
          transform: [
            {
              translateX:
                fontSize *
                interpolate(
                  phase,
                  stops,
                  [0, -0.06, 0.05, -0.04, 0.06, 0],
                  Extrapolation.CLAMP,
                ),
            },
            {
              translateY:
                fontSize *
                interpolate(
                  phase,
                  stops,
                  [0, 0.04, -0.05, -0.03, 0.05, 0],
                  Extrapolation.CLAMP,
                ),
            },
          ],
        };
      }
      case "jelly": {
        const stops = [0, 0.3, 0.5, 0.7, 1];
        return {
          transform: [
            {
              scaleX: interpolate(
                phase,
                stops,
                [1, 1.1, 0.94, 1.02, 1],
                Extrapolation.CLAMP,
              ),
            },
            {
              scaleY: interpolate(
                phase,
                stops,
                [1, 0.9, 1.06, 0.98, 1],
                Extrapolation.CLAMP,
              ),
            },
          ],
        };
      }
      case "pulse":
        return {
          transform: [
            {
              scale: interpolate(
                phase,
                [0, 0.14, 0.28, 0.42, 0.7, 1],
                [1, 1.1, 1, 1.1, 1, 1],
                Extrapolation.CLAMP,
              ),
            },
          ],
        };
    }
  });

interface UnitProps {
  progress: SharedValue<number>;
  animation: MarkdownTextAnimation;
  index: number;
  fontSize: number;
  children: ReactNode;
}

const AnimatedUnit = ({
  progress,
  animation,
  index,
  fontSize,
  children,
}: UnitProps) => {
  const { durationMs, stepMs } = ANIMATION_TIMING[animation];
  const animatedStyle = useUnitStyle(
    progress,
    animation,
    (index * stepMs) / durationMs,
    fontSize,
  );

  return (
    <Animated.View style={[styles.unit, animatedStyle]}>
      {children}
    </Animated.View>
  );
};

interface Props extends TextProps {
  animation: MarkdownTextAnimation;
  children: ReactNode;
}

export const TextAnimation = ({
  animation,
  children,
  level,
  textColor,
  weight,
  style,
}: Props) => {
  const { theme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const progress = useSharedValue(0);
  const { durationMs } = ANIMATION_TIMING[animation];

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: durationMs, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(progress);
  }, [durationMs, progress, reducedMotion]);

  const baseProps: TextProps = { level, textColor, weight, style };
  const units: AnimationUnit[] = [];
  collectUnits(children, baseProps, units, animation);

  const flatStyle = StyleSheet.flatten(style);
  const fontSize =
    typeof flatStyle?.fontSize === "number"
      ? flatStyle.fontSize
      : normalizeTypography(theme.typography.levels[level ?? "body-md"])
          .fontSize;

  const letterCount = units.filter((unit) => unit.kind === "letter").length;
  const plainText = toPlainText(units);

  if (letterCount > MAX_ANIMATED_LETTERS) {
    return (
      <View accessible accessibilityLabel={plainText} style={styles.row}>
        <AnimatedUnit
          progress={progress}
          animation={animation}
          index={0}
          fontSize={fontSize}
        >
          <Typography {...baseProps}>{children}</Typography>
        </AnimatedUnit>
      </View>
    );
  }

  let animatedIndex = 0;
  const words: ReactNode[] = [];
  let currentWord: ReactNode[] = [];

  const closeWord = (key: string) => {
    if (currentWord.length === 0) return;
    words.push(
      <View key={key} style={styles.word}>
        {currentWord}
      </View>,
    );
    currentWord = [];
  };

  units.forEach((unit, unitIndex) => {
    if (unit.kind === "break") {
      closeWord(`word-${unitIndex}`);
      words.push(<View key={`break-${unitIndex}`} style={styles.break} />);
      return;
    }
    if (unit.kind === "nested") {
      closeWord(`word-${unitIndex}`);
      words.push(
        <View key={`nested-${unitIndex}`} style={styles.word}>
          {unit.node}
        </View>,
      );
      return;
    }
    if (unit.kind === "space") {
      closeWord(`word-${unitIndex}`);
      words.push(
        <Typography key={`space-${unitIndex}`} {...unit.textProps}>
          {unit.text}
        </Typography>,
      );
      return;
    }
    currentWord.push(
      <AnimatedUnit
        key={`unit-${unitIndex}`}
        progress={progress}
        animation={animation}
        index={animatedIndex++}
        fontSize={fontSize}
      >
        {unit.kind === "letter" ? (
          <Typography {...unit.textProps}>{unit.text}</Typography>
        ) : (
          unit.node
        )}
      </AnimatedUnit>,
    );
  });
  closeWord("word-last");

  return (
    <View
      accessible
      accessibilityLabel={plainText}
      importantForAccessibility="yes"
      style={styles.row}
    >
      {words}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    flexShrink: 1,
    minWidth: 0,
  },
  word: {
    flexDirection: "row",
    alignItems: "center",
  },
  unit: {
    transformOrigin: "50% 80%",
  },
  break: {
    width: "100%",
    height: 0,
  },
});
