import {
  createColor,
  formatColor,
  getProfileDrawSvgSize,
  handleColor,
  isProfileDrawSketchPaths,
  isProfileDrawStrokeState,
  profileDrawSketchPathsToStrokes,
} from "@mutualzz/ui-core";
import type { DrawCanvasState } from "./ProfileDrawCanvas";
import { PROFILE_DRAW_CANVAS_SIZE } from "./drawCanvas.constants";

const DEFAULT_BACKGROUND = "#1a1a2e";

export const BRUSH_COLORS = [
  "#000000",
  "#ffffff",
  "#f4f4f5",
  "#ef4444",
  "#f59e0b",
  "#22c55e",
  "#3b82f6",
  "#a855f7",
] as const;

export function normalizeHexColor(
  color: string,
  fallback = DEFAULT_BACKGROUND,
) {
  try {
    return formatColor(handleColor(color).hex);
  } catch {
    return fallback;
  }
}

export function brushContrastsWithBackground(
  brush: string,
  background: string,
  minLightnessDelta = 25,
) {
  try {
    const brushLightness = createColor(handleColor(brush).hex).lightness();
    const backgroundLightness = createColor(
      handleColor(background).hex,
    ).lightness();
    return Math.abs(brushLightness - backgroundLightness) >= minLightnessDelta;
  } catch {
    return true;
  }
}

export function getDefaultBrushColor(background: string) {
  try {
    return createColor(handleColor(background).hex).isLight()
      ? "#000000"
      : "#ffffff";
  } catch {
    return "#ffffff";
  }
}

export function resolveInitialBrushColor(
  background: string,
  initial: DrawCanvasState | null,
) {
  const lastStroke = initial?.strokes.at(-1)?.color;
  if (lastStroke) {
    const normalized = normalizeHexColor(lastStroke, lastStroke);
    if (brushContrastsWithBackground(normalized, background)) {
      return normalized;
    }
  }

  const preferred = BRUSH_COLORS.find((color) =>
    brushContrastsWithBackground(color, background),
  );

  return preferred ?? getDefaultBrushColor(background);
}

export function visibleBrushColors(background: string) {
  return BRUSH_COLORS.filter((color) =>
    brushContrastsWithBackground(color, background),
  );
}

const DESKTOP_DRAW_CANVAS_SIZE = 380;

export function parseDrawCanvasState(
  paths: string | null,
  backgroundColor?: string | null,
  svgData?: string | null,
): DrawCanvasState | null {
  if (!paths) return null;

  const resolvedBackground = backgroundColor ?? DEFAULT_BACKGROUND;

  try {
    const parsed: unknown = JSON.parse(paths);

    if (isProfileDrawStrokeState(parsed)) {
      return {
        strokes: parsed.strokes,
        backgroundColor: parsed.backgroundColor ?? resolvedBackground,
        canvasSize: parsed.canvasSize ?? PROFILE_DRAW_CANVAS_SIZE,
      };
    }

    if (isProfileDrawSketchPaths(parsed)) {
      return {
        strokes: profileDrawSketchPathsToStrokes(
          parsed,
          getProfileDrawSvgSize(svgData) ?? DESKTOP_DRAW_CANVAS_SIZE,
          PROFILE_DRAW_CANVAS_SIZE,
          resolvedBackground,
        ),
        backgroundColor: resolvedBackground,
        canvasSize: PROFILE_DRAW_CANVAS_SIZE,
      };
    }
  } catch {
    return null;
  }

  return null;
}
