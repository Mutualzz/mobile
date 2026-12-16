import { ColorInput } from "@components/ColorInput";
import { IconButton } from "@components/IconButton";
import { TextAnimation } from "@components/Markdown/components/TextAnimation";
import { TextEffect } from "@components/Markdown/components/TextEffect";
import { Paper } from "@components/Paper";
import {
  resolveShadowStyle,
  shimmerFill,
} from "@components/User/UserDisplayName";
import { useAppStore } from "@hooks/useStores";
import {
  resolveMarkdownTextAnimation,
  resolveMarkdownTextEffect,
} from "@mutualzz/client";
import {
  DISPLAY_NAME_EFFECTS,
  type DisplayNameEffect,
  MARKDOWN_TEXT_ANIMATIONS,
  type MarkdownTextAnimation,
} from "@mutualzz/types";
import type { ColorLike } from "@mutualzz/ui-core";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import {
  MARKDOWN_COLOR_PRESETS,
  resolveMarkdownTextColor,
} from "@mutualzz/validators";
import type { FormatWrapper } from "@utils/markdown/formatting";
import { observer } from "mobx-react-lite";
import {
  CodeIcon,
  EyeIcon,
  EyeSlashIcon,
  PaletteIcon,
  QuotesIcon,
  SparkleIcon,
  TextBIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
  WaveSineIcon,
  type IconProps,
} from "phosphor-react-native";
import { useState, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet } from "react-native";

const PRESET_ENTRIES = Object.entries(MARKDOWN_COLOR_PRESETS);

type ToolbarPicker = "color" | "effect" | "anim";

interface Props {
  activeWrappers: FormatWrapper[];
  quoteActive: boolean;
  onToggleWrapper: (wrapper: FormatWrapper) => void;
  onToggleQuote: () => void;
  onApplyTag: (tagName: "color" | "effect" | "anim", value: string) => void;
  activeColorValue?: string | null;
  activeEffectValue?: string | null;
  activeAnimationValue?: string | null;
}

export const FormattingToolbar = observer(
  ({
    activeWrappers,
    quoteActive,
    onToggleWrapper,
    onToggleQuote,
    onApplyTag,
    activeColorValue,
    activeEffectValue,
    activeAnimationValue,
  }: Props) => {
    const { t } = useTranslation("common");
    const { theme } = useTheme();
    const app = useAppStore();
    const [openPicker, setOpenPicker] = useState<ToolbarPicker | null>(null);
    const [customColor, setCustomColor] = useState("#ed4245");
    const selectedColor = activeColorValue
      ? resolveMarkdownTextColor(activeColorValue)
      : null;
    const selectedEffect = activeEffectValue
      ? resolveMarkdownTextEffect(activeEffectValue)
      : null;
    const selectedAnimation = activeAnimationValue
      ? resolveMarkdownTextAnimation(activeAnimationValue)
      : null;

    const activeColor = String(theme.colors.success);
    const idleColor = String(theme.typography.colors.primary);

    const toolButton = (
      label: string,
      Icon: ComponentType<IconProps>,
      active: boolean,
      onPress: () => void,
    ) => (
      <IconButton
        key={label}
        size="sm"
        variant="plain"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}
        onPress={onPress}
      >
        <Icon
          weight="bold"
          size={18}
          color={active ? activeColor : idleColor}
        />
      </IconButton>
    );

    const wrapperButton = (
      wrapper: FormatWrapper,
      label: string,
      Icon: ComponentType<IconProps>,
    ) =>
      toolButton(label, Icon, activeWrappers.includes(wrapper), () =>
        onToggleWrapper(wrapper),
      );

    const togglePicker = (picker: ToolbarPicker) =>
      setOpenPicker((current) => (current === picker ? null : picker));

    const applyEffect = (effect: DisplayNameEffect) => {
      onApplyTag("effect", effect);
      setOpenPicker(null);
    };

    const applyAnimation = (animation: MarkdownTextAnimation) => {
      onApplyTag("anim", animation);
      setOpenPicker(null);
    };

    const spoilerActive = activeWrappers.includes("||");

    return (
      <Paper
        surfaceRole="toolbar"
        variant="elevation"
        elevation={app.settings?.preferEmbossed ? 3 : 2}
        style={styles.toolbar}
      >
        {openPicker === "color" ? (
          <Box style={styles.picker}>
            <Box style={styles.swatches}>
              {PRESET_ENTRIES.map(([name, hex]) => (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  onPress={() => {
                    onApplyTag("color", name);
                    setOpenPicker(null);
                  }}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: hex,
                      borderColor: `${theme.typography.colors.muted}44`,
                    },
                    selectedColor &&
                      resolveMarkdownTextColor(name) === selectedColor && {
                        borderWidth: 2,
                        borderColor: theme.typography.colors.primary,
                      },
                  ]}
                />
              ))}
            </Box>
            <ColorInput
              value={(selectedColor ?? customColor) as ColorLike}
              allowGradient={false}
              fullWidth
              onChange={(value) => {
                const next = String(value);
                setCustomColor(next);
                if (resolveMarkdownTextColor(next)) onApplyTag("color", next);
              }}
            />
          </Box>
        ) : null}
        {openPicker === "effect" ? (
          <Box style={[styles.picker, styles.effects]}>
            {DISPLAY_NAME_EFFECTS.map((effect) => (
              <Pressable
                key={effect}
                accessibilityRole="button"
                onPress={() => applyEffect(effect)}
                accessibilityState={{ selected: selectedEffect === effect }}
                style={[
                  styles.effectButton,
                  selectedEffect === effect && {
                    borderRadius: 6,
                    backgroundColor: `${theme.colors.success}33`,
                  },
                ]}
              >
                {effect === "rainbow" || effect === "shimmer" ? (
                  <TextEffect
                    fill={
                      effect === "rainbow"
                        ? { kind: "rainbow" }
                        : shimmerFill(idleColor, String(theme.colors.primary))
                    }
                    level="body-sm"
                    textColor="primary"
                    weight={700}
                  >
                    {t(`markdown.effects.${effect}`)}
                  </TextEffect>
                ) : (
                  <Typography
                    level="body-sm"
                    weight={700}
                    style={
                      resolveShadowStyle(
                        effect,
                        String(theme.colors.primary),
                      ) ?? undefined
                    }
                  >
                    {t(`markdown.effects.${effect}`)}
                  </Typography>
                )}
              </Pressable>
            ))}
          </Box>
        ) : null}
        {openPicker === "anim" ? (
          <Box style={[styles.picker, styles.effects]}>
            {MARKDOWN_TEXT_ANIMATIONS.map((animation) => (
              <Pressable
                key={animation}
                accessibilityRole="button"
                onPress={() => applyAnimation(animation)}
                accessibilityState={{
                  selected: selectedAnimation === animation,
                }}
                style={[
                  styles.effectButton,
                  selectedAnimation === animation && {
                    borderRadius: 6,
                    backgroundColor: `${theme.colors.success}33`,
                  },
                ]}
              >
                <TextAnimation
                  animation={animation}
                  level="body-sm"
                  textColor="primary"
                  weight={700}
                >
                  {t(`markdown.animations.${animation}`)}
                </TextAnimation>
              </Pressable>
            ))}
          </Box>
        ) : null}
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="always"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.buttons}
        >
          {wrapperButton("**", t("markdown.bold"), TextBIcon)}
          {wrapperButton("*", t("markdown.italic"), TextItalicIcon)}
          {wrapperButton("__", t("markdown.underline"), TextUnderlineIcon)}
          {wrapperButton(
            "~~",
            t("markdown.strikethrough"),
            TextStrikethroughIcon,
          )}
          <Box
            style={[
              styles.divider,
              { backgroundColor: theme.typography.colors.muted },
            ]}
          />
          {toolButton(
            t("markdown.blockquote"),
            QuotesIcon,
            quoteActive,
            onToggleQuote,
          )}
          {wrapperButton("`", t("markdown.code"), CodeIcon)}
          {toolButton(
            t("markdown.spoiler"),
            spoilerActive ? EyeSlashIcon : EyeIcon,
            spoilerActive,
            () => onToggleWrapper("||"),
          )}
          {toolButton(
            t("markdown.color"),
            PaletteIcon,
            openPicker === "color" || !!selectedColor,
            () => togglePicker("color"),
          )}
          {toolButton(
            t("markdown.effect"),
            SparkleIcon,
            openPicker === "effect" || !!selectedEffect,
            () => togglePicker("effect"),
          )}
          {toolButton(
            t("markdown.animation"),
            WaveSineIcon,
            openPicker === "anim" || !!selectedAnimation,
            () => togglePicker("anim"),
          )}
        </ScrollView>
      </Paper>
    );
  },
);

const styles = StyleSheet.create({
  toolbar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: "100%",
    marginBottom: 6,
    zIndex: 20,
    borderRadius: 12,
    padding: 4,
    gap: 6,
  },
  buttons: {
    alignItems: "center",
    gap: 2,
  },
  divider: {
    width: 1,
    height: 20,
    marginHorizontal: 4,
    opacity: 0.25,
  },
  picker: {
    padding: 6,
    gap: 10,
  },
  swatches: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
  },
  effects: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
  },
  effectButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
