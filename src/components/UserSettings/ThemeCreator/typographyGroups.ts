import { baseDarkTheme, type TypographyLevel } from "@mutualzz/ui-core";

export type TypographyGroup =
  | "body"
  | "label"
  | "title"
  | "heading"
  | "display";

export const typographyGroups: Record<TypographyGroup, TypographyLevel[]> = {
  body: ["body-xs", "body-sm", "body-md", "body-lg"],
  label: ["label-xs", "label-sm"],
  title: ["title-sm", "title-md", "title-lg"],
  heading: ["h1", "h2", "h3", "h4", "h5", "h6"],
  display: ["display-xs", "display-sm", "display-md", "display-lg"],
};

export const baseTypographyLevels = baseDarkTheme.typography.levels;

export const TEXT_SCALE_MIN = 80;
export const TEXT_SCALE_MAX = 130;
export const TEXT_SCALE_STEP = 5;

const largestLevel = (group: TypographyGroup) =>
  typographyGroups[group].reduce((largest, level) =>
    baseTypographyLevels[level].fontSize >
    baseTypographyLevels[largest].fontSize
      ? level
      : largest,
  );

export const readTextScale = (
  levels: Partial<Record<TypographyLevel, { fontSize: number }>> | undefined,
  group: TypographyGroup,
) => {
  const referenceLevel = largestLevel(group);
  const currentSize =
    levels?.[referenceLevel]?.fontSize ??
    baseTypographyLevels[referenceLevel].fontSize;
  const percent =
    (currentSize / baseTypographyLevels[referenceLevel].fontSize) * 100;
  return Math.round(percent / TEXT_SCALE_STEP) * TEXT_SCALE_STEP;
};
