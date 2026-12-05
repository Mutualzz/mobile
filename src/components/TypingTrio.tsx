import { Twemoji } from "@components/emojis/Twemoji";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import type { APITypingEmojis, TypingEmojiAnimation } from "@mutualzz/types";
import {
  markTypingEmojiFailed,
  typingExpressionUrl,
} from "@utils/typingEmojis";
import { Image } from "expo-image";
import { observer } from "mobx-react-lite";
import Animated, { type CSSAnimationKeyframes } from "react-native-reanimated";

const ANIMATIONS: Record<
  TypingEmojiAnimation,
  { keyframes: CSSAnimationKeyframes; duration: number; stagger: number }
> = {
  bounce: {
    keyframes: {
      "0%, 60%, 100%": { transform: [{ translateY: 0 }], opacity: 0.6 },
      "30%": { transform: [{ translateY: -3 }], opacity: 1 },
    },
    duration: 1.2,
    stagger: 0.2,
  },
  shimmer: {
    keyframes: {
      "0%, 60%, 100%": { transform: [{ scale: 1 }], opacity: 0.7 },
      "30%": { transform: [{ scale: 1.1 }], opacity: 1 },
    },
    duration: 1.5,
    stagger: 0.25,
  },
  wave: {
    keyframes: {
      "0%, 50%, 100%": { transform: [{ translateY: 0 }] },
      "25%": { transform: [{ translateY: -6 }] },
    },
    duration: 1.2,
    stagger: 0.15,
  },
  pulse: {
    keyframes: {
      "0%, 60%, 100%": { transform: [{ scale: 1 }] },
      "30%": { transform: [{ scale: 1.3 }] },
    },
    duration: 1.2,
    stagger: 0.2,
  },
  spin: {
    keyframes: {
      "0%": { transform: [{ rotate: "0deg" }] },
      "50%, 100%": { transform: [{ rotate: "360deg" }] },
    },
    duration: 1.8,
    stagger: 0.3,
  },
  jelly: {
    keyframes: {
      "0%, 60%, 100%": { transform: [{ scaleX: 1 }, { scaleY: 1 }] },
      "15%": { transform: [{ scaleX: 1.25 }, { scaleY: 0.75 }] },
      "30%": { transform: [{ scaleX: 0.8 }, { scaleY: 1.2 }] },
      "45%": { transform: [{ scaleX: 1.1 }, { scaleY: 0.9 }] },
    },
    duration: 1.4,
    stagger: 0.2,
  },
};

interface TypingTrioProps {
  emojis: APITypingEmojis | null;
  animation?: TypingEmojiAnimation;
  emojiSize: number;
  dotSize: number;
  dotColor: string;
}

export const TypingTrio = observer(
  ({
    emojis,
    animation = "bounce",
    emojiSize,
    dotSize,
    dotColor,
  }: TypingTrioProps) => {
    const reducedMotion = usePrefersReducedMotion();

    const motion = (index: number) => {
      if (reducedMotion) return null;
      const { keyframes, duration, stagger } =
        ANIMATIONS[emojis ? animation : "bounce"];
      return {
        animationName: keyframes,
        animationDuration: `${duration}s`,
        animationDelay: `${index * stagger}s`,
        animationIterationCount: "infinite" as const,
        animationTimingFunction: "ease-in-out" as const,
      };
    };

    if (!emojis)
      return (
        <>
          {[0, 1, 2].map((index) => (
            <Animated.View
              key={index}
              style={[
                {
                  width: dotSize,
                  height: dotSize,
                  borderRadius: dotSize / 2,
                  backgroundColor: dotColor,
                },
                motion(index),
              ]}
            />
          ))}
        </>
      );

    return (
      <>
        {emojis.map((slot, index) => {
          const expressionUrl = typingExpressionUrl(slot);

          return (
            <Animated.View
              key={index}
              style={[
                {
                  width: emojiSize,
                  height: emojiSize,
                  alignItems: "center",
                  justifyContent: "center",
                },
                motion(index),
              ]}
            >
              {expressionUrl ? (
                <Image
                  source={{ uri: expressionUrl }}
                  style={{ width: emojiSize, height: emojiSize }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  accessibilityLabel={
                    slot.type === "expression" ? slot.name : undefined
                  }
                  onError={() => {
                    if (slot.type === "expression")
                      markTypingEmojiFailed(slot.id);
                  }}
                />
              ) : slot.type === "unicode" ? (
                <Twemoji value={slot.value} size={emojiSize} />
              ) : null}
            </Animated.View>
          );
        })}
      </>
    );
  },
);
