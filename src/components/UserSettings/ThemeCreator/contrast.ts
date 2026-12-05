import {
  createColor,
  extractColors,
  extractGradientInfo,
  isValidGradient,
  type ColorLike,
} from "@mutualzz/ui-core";

export const contrastTextColors = [
  "primary",
  "secondary",
  "accent",
  "muted",
] as const;

export type ContrastTextColor = (typeof contrastTextColors)[number];
export type ContrastSurface = "background" | "surface";

interface ContrastTheme {
  colors: Record<ContrastSurface, ColorLike>;
  typography: { colors: Record<ContrastTextColor, ColorLike> };
}

export interface ContrastIssue extends ContrastResult {
  textColor: ContrastTextColor;
  target: number;
}

export const contrastTargets: Record<ContrastTextColor, number> = {
  primary: 4.5,
  secondary: 4.5,
  accent: 3,
  muted: 3,
};

const solidStops = (color: ColorLike) => {
  if (!isValidGradient(color)) return [color];

  const gradient = extractGradientInfo(color);
  if (!gradient || gradient.positions.length !== gradient.colors.length)
    return extractColors(color) ?? [];

  const { colors, positions } = gradient;
  return colors.filter((_, index) => {
    const position = positions[index];
    const coversBefore = index > 0 && position > positions[index - 1];
    const coversAfter =
      index < colors.length - 1 && positions[index + 1] > position;
    const isFirstFromStart = index === 0 && position > 0;
    const isLastToEnd = index === colors.length - 1 && position < 1;
    return coversBefore || coversAfter || isFirstFromStart || isLastToEnd;
  });
};

export interface ContrastResult {
  ratio: number;
  surface: ContrastSurface;
}

export const findLowestContrast = (
  textColor: ColorLike,
  surfaces: Record<ContrastSurface, ColorLike>,
): ContrastResult | null => {
  const text = createColor(textColor);
  let lowest: ContrastResult | null = null;

  for (const surface of Object.keys(surfaces) as ContrastSurface[]) {
    for (const stop of solidStops(surfaces[surface])) {
      const ratio = text.contrast(createColor(stop));
      if (!lowest || ratio < lowest.ratio) lowest = { ratio, surface };
    }
  }

  return lowest;
};

export const findContrastIssue = (
  theme: ContrastTheme,
  textColor: ContrastTextColor,
): ContrastIssue | null => {
  const lowest = findLowestContrast(theme.typography.colors[textColor], {
    background: theme.colors.background,
    surface: theme.colors.surface,
  });
  const target = contrastTargets[textColor];
  if (!lowest || lowest.ratio >= target) return null;
  return { ...lowest, textColor, target };
};

export const findWorstContrastIssue = (theme: ContrastTheme) =>
  contrastTextColors
    .map((textColor) => findContrastIssue(theme, textColor))
    .filter((issue): issue is ContrastIssue => issue !== null)
    .sort(
      (first, second) =>
        first.ratio / first.target - second.ratio / second.target,
    )[0] ?? null;
