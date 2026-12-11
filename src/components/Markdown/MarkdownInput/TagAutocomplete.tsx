import {
  AutocompletePanel,
  AutocompleteRow,
} from "@components/Markdown/MarkdownInput/AutocompletePanel";
import { TextAnimation } from "@components/Markdown/components/TextAnimation";
import { TextEffect } from "@components/Markdown/components/TextEffect";
import {
  resolveShadowStyle,
  shimmerFill,
} from "@components/User/UserDisplayName";
import {
  DISPLAY_NAME_EFFECTS,
  MARKDOWN_TEXT_ANIMATIONS,
} from "@mutualzz/types";
import { Box, Typography, useTheme } from "@mutualzz/ui-native";
import {
  MARKDOWN_TAG_NAMES,
  type MarkdownTagName,
  type TagSuggestionQuery,
} from "@utils/markdown/composerQueries";
import { MARKDOWN_COLOR_PRESETS } from "@mutualzz/validators";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";

const COLOR_PRESET_ENTRIES = Object.entries(MARKDOWN_COLOR_PRESETS);

interface TagItem {
  id: string;
  label: ReactNode;
  description?: string;
  pick: () => void;
}

interface Props {
  query: TagSuggestionQuery;
  onSelectName: (tagName: MarkdownTagName) => void;
  onSelectValue: (tagName: MarkdownTagName, value: string) => void;
}

export const TagAutocomplete = ({
  query,
  onSelectName,
  onSelectValue,
}: Props) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();

  let items: TagItem[];
  if (query.stage === "name") {
    items = MARKDOWN_TAG_NAMES.filter((tagName) =>
      tagName.startsWith(query.query),
    ).map((tagName) => ({
      id: tagName,
      label: (
        <Typography level="body-sm" weight={600}>
          [{tagName}=
        </Typography>
      ),
      description: t(`markdown.tagSuggestions.${tagName}Description`),
      pick: () => onSelectName(tagName),
    }));
  } else if (query.tagName === "color") {
    items = COLOR_PRESET_ENTRIES.filter(([name]) =>
      name.startsWith(query.query),
    ).map(([name, hex]) => ({
      id: name,
      label: (
        <>
          <Box
            style={[
              styles.swatch,
              {
                backgroundColor: hex,
                borderColor: `${theme.typography.colors.muted}44`,
              },
            ]}
          />
          <Typography level="body-sm" weight={600}>
            {name}
          </Typography>
        </>
      ),
      pick: () => onSelectValue("color", name),
    }));
  } else if (query.tagName === "anim") {
    items = MARKDOWN_TEXT_ANIMATIONS.filter((animation) =>
      animation.startsWith(query.query),
    ).map((animation) => ({
      id: animation,
      label: (
        <TextAnimation
          animation={animation}
          level="body-sm"
          textColor="primary"
          weight={700}
        >
          {t(`markdown.animations.${animation}`)}
        </TextAnimation>
      ),
      description: animation,
      pick: () => onSelectValue("anim", animation),
    }));
  } else {
    items = DISPLAY_NAME_EFFECTS.filter((effect) =>
      effect.startsWith(query.query),
    ).map((effect) => ({
      id: effect,
      label:
        effect === "rainbow" || effect === "shimmer" ? (
          <TextEffect
            fill={
              effect === "rainbow"
                ? { kind: "rainbow" }
                : shimmerFill(
                    String(theme.typography.colors.primary),
                    String(theme.colors.primary),
                  )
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
            weight={600}
            style={
              resolveShadowStyle(effect, String(theme.colors.primary)) ??
              undefined
            }
          >
            {t(`markdown.effects.${effect}`)}
          </Typography>
        ),
      description: effect,
      pick: () => onSelectValue("effect", effect),
    }));
  }

  if (items.length === 0) return null;

  const title =
    query.stage === "name"
      ? t("markdown.tagSuggestions.tags")
      : query.tagName === "color"
        ? t("markdown.tagSuggestions.colors")
        : query.tagName === "anim"
          ? t("markdown.tagSuggestions.animations")
          : t("markdown.tagSuggestions.effects");

  return (
    <AutocompletePanel title={title}>
      {items.map((item) => (
        <AutocompleteRow
          key={item.id}
          onPress={item.pick}
          start={item.label}
          end={
            item.description ? (
              <Typography level="body-xs" textColor="secondary">
                {item.description}
              </Typography>
            ) : undefined
          }
        />
      ))}
    </AutocompletePanel>
  );
};

const styles = StyleSheet.create({
  swatch: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
  },
});
