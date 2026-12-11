import {
  type APICosmeticSpec,
  COSMETIC_DECORATION_AVATAR_AREA,
  COSMETIC_FRAME_DEFAULT_CARD_RADIUS,
  COSMETIC_FRAME_IMAGE_OUTSET,
  COSMETIC_FRAME_IMAGE_SCALE,
  COSMETIC_FRAME_IMAGE_SLICE,
  COSMETIC_FRAME_UNIT,
  COSMETIC_IMAGE_SIZES,
  type CosmeticAnimation,
  type CosmeticFillLayer,
  type CosmeticLayer,
  type CosmeticOrbitLayer,
  type CosmeticRingLayer,
  MIN_DECORATION_ART_AVATAR_SIZE,
} from "@mutualzz/types";
import {
  BlendMode,
  BlurStyle,
  ClipOp,
  FillType,
  type SkCanvas,
  type SkImage,
  Skia,
  type SkPath,
  type SkRRect,
  TileMode,
} from "@shopify/react-native-skia";
import {
  cycleProgress,
  pulseOpacity,
  seededRandom,
  shiftPosition,
  shimmerOffset,
  sparkleTiming,
  twinkle,
} from "./cosmeticTiming";

export const DEFAULT_DASHES = 16;
const DASH_FILL = 0.6;
const DECORATION_SPARKLE_SCALE = 1.5;
const SPARKLE_GLOW_DEVIATION = 2;
const SPARKLE_SHAPE: [number, number][] = [
  [0.5, 0],
  [0.61, 0.39],
  [1, 0.5],
  [0.61, 0.61],
  [0.5, 1],
  [0.39, 0.61],
  [0, 0.5],
  [0.39, 0.39],
];
const HUGE = 100000;
const BOX_SPARKLE_WIDTH_SCALE = 0.5;
const PROFILE_EFFECT_WASH_HEIGHT = 0.45;
const PROFILE_EFFECT_WASH_OPACITY = 0.6;

export const IMAGE_CANVAS_SCALE =
  COSMETIC_IMAGE_SIZES.decoration.width / COSMETIC_DECORATION_AVATAR_AREA;

export const showsImageArt = (size: number) => {
  "worklet";
  return size >= MIN_DECORATION_ART_AVATAR_SIZE;
};

export const layerAnimates = (layer: CosmeticLayer) => {
  "worklet";
  switch (layer.type) {
    case "ring":
      return !!layer.animation;
    case "glow":
      return !!layer.animation;
    case "fill":
      return !!layer.animation;
    case "sparkles":
      return layer.animation?.type === "twinkle";
    case "orbit":
      return !!layer.animation;
    case "shimmer":
      return true;
    default:
      return false;
  }
};

export const specAnimates = (spec: APICosmeticSpec) =>
  spec.layers.some((layer) => layerAnimates(layer));

export const animationOpacity = (
  animation: CosmeticAnimation | null | undefined,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  if (!animate || animation?.type !== "pulse") return 1;
  return pulseOpacity(cycleProgress(timeMs, animation.durationMs));
};

export const colorWithOpacity = (color: string, opacity: number) => {
  "worklet";
  const parsed = Skia.Color(color);
  parsed[3] = parsed[3] * opacity;
  return parsed;
};

export const roundedRect = (
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) => {
  "worklet";
  const clamped = Math.max(0, Math.min(radius, width / 2, height / 2));
  return Skia.RRectXY(Skia.XYWHRect(x, y, width, height), clamped, clamped);
};

export const ringShader = (
  layer: Pick<CosmeticRingLayer, "stops" | "style">,
  centerX: number,
  centerY: number,
) => {
  "worklet";
  const { stops } = layer;
  if (stops.length === 1) return null;
  const colors: Float32Array[] = [];
  const positions: number[] = [];
  if (layer.style === "bands") {
    const bandSize = 1 / stops.length;
    stops.forEach((stop, index) => {
      colors.push(Skia.Color(stop), Skia.Color(stop));
      positions.push(index * bandSize, (index + 1) * bandSize);
    });
  } else {
    const looped = [...stops, stops[0]];
    looped.forEach((stop, index) => {
      colors.push(Skia.Color(stop));
      positions.push(index / (looped.length - 1));
    });
  }
  return Skia.Shader.MakeSweepGradient(
    centerX,
    centerY,
    colors,
    positions,
    TileMode.Clamp,
    undefined,
    0,
    -90,
    270,
  );
};

const bandPath = (outer: SkRRect, inner: SkRRect | null) => {
  "worklet";
  const path = Skia.Path.Make();
  path.addRRect(outer);
  if (inner) path.addRRect(inner);
  path.setFillType(FillType.EvenOdd);
  return path;
};

export const dashWedges = (
  centerX: number,
  centerY: number,
  dashes: number,
) => {
  "worklet";
  const path = Skia.Path.Make();
  const segment = 360 / dashes;
  const bounds = Skia.XYWHRect(
    centerX - HUGE,
    centerY - HUGE,
    HUGE * 2,
    HUGE * 2,
  );
  for (let index = 0; index < dashes; index++) {
    path.moveTo(centerX, centerY);
    path.arcToOval(bounds, -90 + index * segment, segment * DASH_FILL, false);
    path.close();
  }
  return path;
};

export interface RingDraw {
  layer: CosmeticRingLayer;
  outer: SkRRect;
  inner: SkRRect | null;
  centerX: number;
  centerY: number;
  clip?: SkPath | null;
}

export const drawRing = (
  canvas: SkCanvas,
  { layer, outer, inner, centerX, centerY, clip }: RingDraw,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  const opacity = animationOpacity(layer.animation, timeMs, animate);
  const rotates =
    animate && layer.animation?.type === "rotate" && layer.stops.length > 1;
  canvas.save();
  canvas.clipPath(bandPath(outer, inner), ClipOp.Intersect, true);
  if (clip) canvas.clipPath(clip, ClipOp.Intersect, true);
  if (layer.style === "dashed")
    canvas.clipPath(
      dashWedges(centerX, centerY, layer.dashes ?? DEFAULT_DASHES),
      ClipOp.Intersect,
      true,
    );
  if (rotates && layer.animation)
    canvas.rotate(
      cycleProgress(timeMs, layer.animation.durationMs) * 360,
      centerX,
      centerY,
    );
  const shader = ringShader(layer, centerX, centerY);
  if (shader) {
    paint.setShader(shader);
    paint.setAlphaf(opacity);
  } else {
    paint.setColor(colorWithOpacity(layer.stops[0], opacity));
  }
  canvas.drawRect(
    Skia.XYWHRect(centerX - HUGE, centerY - HUGE, HUGE * 2, HUGE * 2),
    paint,
  );
  canvas.restore();
};

export const drawGlow = (
  canvas: SkCanvas,
  shape: SkRRect,
  blur: number,
  color: string,
  opacity: number,
) => {
  "worklet";
  const spread = blur * 0.4;
  const rect = shape.rect;
  const grown = Skia.RRectXY(
    Skia.XYWHRect(
      rect.x - spread,
      rect.y - spread,
      rect.width + spread * 2,
      rect.height + spread * 2,
    ),
    shape.rx + spread,
    shape.ry + spread,
  );
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(colorWithOpacity(color, opacity));
  if (blur > 0)
    paint.setMaskFilter(
      Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blur / 2, false),
    );
  canvas.drawRRect(grown, paint);
};

export const drawDot = (
  canvas: SkCanvas,
  centerX: number,
  centerY: number,
  diameter: number,
  color: string,
  opacity: number,
) => {
  "worklet";
  const glow = Skia.Paint();
  glow.setAntiAlias(true);
  glow.setColor(colorWithOpacity(color, opacity));
  glow.setMaskFilter(
    Skia.MaskFilter.MakeBlur(BlurStyle.Normal, diameter / 2, false),
  );
  canvas.drawCircle(centerX, centerY, diameter / 2, glow);
  const dot = Skia.Paint();
  dot.setAntiAlias(true);
  dot.setColor(colorWithOpacity(color, opacity));
  canvas.drawCircle(centerX, centerY, diameter / 2, dot);
};

export interface SparkleDraw {
  centerX: number;
  centerY: number;
  width: number;
  color: string;
  durationMs: number;
  delayMs: number;
}

export const drawSparkle = (
  canvas: SkCanvas,
  sparkle: SparkleDraw,
  timeMs: number,
  twinkles: boolean,
) => {
  "worklet";
  const frame = twinkles
    ? twinkle(cycleProgress(timeMs, sparkle.durationMs, sparkle.delayMs))
    : { opacity: 1, scale: 1, rotationDegrees: 0 };
  if (frame.opacity <= 0) return;
  const half = sparkle.width / 2;
  const path = Skia.Path.Make();
  SPARKLE_SHAPE.forEach(([x, y], index) => {
    const pointX = sparkle.centerX - half + x * sparkle.width;
    const pointY = sparkle.centerY - half + y * sparkle.width;
    if (index === 0) path.moveTo(pointX, pointY);
    else path.lineTo(pointX, pointY);
  });
  path.close();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(colorWithOpacity(sparkle.color, frame.opacity));
  paint.setImageFilter(
    Skia.ImageFilter.MakeDropShadow(
      0,
      0,
      SPARKLE_GLOW_DEVIATION,
      SPARKLE_GLOW_DEVIATION,
      Skia.Color(sparkle.color),
    ),
  );
  canvas.save();
  canvas.translate(sparkle.centerX, sparkle.centerY);
  canvas.rotate(frame.rotationDegrees, 0, 0);
  canvas.scale(frame.scale, frame.scale);
  canvas.translate(-sparkle.centerX, -sparkle.centerY);
  canvas.drawPath(path, paint);
  canvas.restore();
};

export const orbitDotSize = (layer: CosmeticOrbitLayer, size: number) => {
  "worklet";
  return Math.max(2, layer.size * size);
};

export const decorationPadding = (spec: APICosmeticSpec, size: number) =>
  Math.max(
    0,
    ...spec.layers.map((layer) => {
      if (layer.type === "ring") return (layer.offset ?? 0) * size;
      if (
        (layer.type === "image" || layer.type === "sparkles") &&
        showsImageArt(size)
      )
        return ((IMAGE_CANVAS_SCALE - 1) / 2) * size;
      if (layer.type === "orbit")
        return (layer.offset ?? 0) * size + orbitDotSize(layer, size) / 2;
      return 0;
    }),
  );

export const decorationGlowPadding = (spec: APICosmeticSpec, size: number) =>
  Math.max(
    0,
    ...spec.layers.map((layer) =>
      layer.type === "glow" ? layer.blur * size * 1.9 : 0,
    ),
  );

export const drawDecorationGlow = (
  canvas: SkCanvas,
  layers: CosmeticLayer[],
  size: number,
  padding: number,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const shape = roundedRect(padding, padding, size, size, size / 2);
  for (const layer of layers) {
    if (layer.type !== "glow") continue;
    drawGlow(
      canvas,
      shape,
      layer.blur * size,
      layer.color,
      animationOpacity(layer.animation, timeMs, animate),
    );
  }
};

export const drawDecorationLayers = (
  canvas: SkCanvas,
  layers: CosmeticLayer[],
  size: number,
  padding: number,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const center = padding + size / 2;
  for (const layer of layers) {
    if (layer.type === "ring") {
      const thickness = Math.max(1, layer.thickness * size);
      const inset = padding - (layer.offset ?? 0) * size;
      const outerSize = size + (padding - inset) * 2;
      const outer = roundedRect(
        inset,
        inset,
        outerSize,
        outerSize,
        outerSize / 2,
      );
      const innerSize = outerSize - thickness * 2;
      const inner =
        innerSize > 0
          ? roundedRect(
              inset + thickness,
              inset + thickness,
              innerSize,
              innerSize,
              innerSize / 2,
            )
          : null;
      drawRing(
        canvas,
        { layer, outer, inner, centerX: center, centerY: center },
        timeMs,
        animate,
      );
    } else if (layer.type === "sparkles") {
      if (!showsImageArt(size)) continue;
      const random = seededRandom(layer.seed ?? 1);
      const twinkles = animate && layer.animation?.type === "twinkle";
      for (let index = 0; index < layer.count; index++) {
        const angle = random() * Math.PI * 2;
        const distance = (0.53 + random() * 0.07) * size;
        const scale = 0.6 + random() * 0.6;
        const timing = sparkleTiming(layer.animation?.durationMs, random);
        drawSparkle(
          canvas,
          {
            centerX: center + Math.cos(angle) * distance,
            centerY: center + Math.sin(angle) * distance,
            width: layer.size * size * DECORATION_SPARKLE_SCALE * scale,
            color: layer.color,
            ...timing,
          },
          timeMs,
          twinkles,
        );
      }
    } else if (layer.type === "orbit") {
      const orbitRadius = (0.5 + (layer.offset ?? 0)) * size;
      const dotSize = orbitDotSize(layer, size);
      const { animation } = layer;
      const rotation =
        animate && animation?.type === "rotate"
          ? cycleProgress(timeMs, animation.durationMs) * Math.PI * 2
          : 0;
      const opacity = animationOpacity(animation, timeMs, animate);
      for (let index = 0; index < layer.count; index++) {
        const angle = (index / layer.count) * Math.PI * 2 + rotation;
        drawDot(
          canvas,
          center + Math.cos(angle) * orbitRadius,
          center + Math.sin(angle) * orbitRadius,
          dotSize,
          layer.color,
          opacity,
        );
      }
    }
  }
};

export type LayerSegment =
  | { type: "canvas"; start: number; layers: CosmeticLayer[] }
  | { type: "image"; index: number; assetId: string };

export const layerSegments = (layers: CosmeticLayer[]): LayerSegment[] => {
  const segments: LayerSegment[] = [];
  let current: CosmeticLayer[] = [];
  let start = 0;
  layers.forEach((layer, index) => {
    if (layer.type === "image") {
      if (current.length)
        segments.push({ type: "canvas", start, layers: current });
      segments.push({ type: "image", index, assetId: layer.assetId });
      current = [];
      start = index + 1;
      return;
    }
    current.push(layer);
  });
  if (current.length) segments.push({ type: "canvas", start, layers: current });
  return segments;
};

const cssGradientPoints = (
  angleDegrees: number,
  left: number,
  top: number,
  width: number,
  height: number,
) => {
  "worklet";
  const radians = (angleDegrees * Math.PI) / 180;
  const directionX = Math.sin(radians);
  const directionY = -Math.cos(radians);
  const length =
    Math.abs(width * Math.sin(radians)) + Math.abs(height * Math.cos(radians));
  const centerX = left + width / 2;
  const centerY = top + height / 2;
  return {
    start: Skia.Point(
      centerX - (directionX * length) / 2,
      centerY - (directionY * length) / 2,
    ),
    end: Skia.Point(
      centerX + (directionX * length) / 2,
      centerY + (directionY * length) / 2,
    ),
  };
};

const gradientColors = (
  stops: string[],
  opacity: number,
  repeatFirst: boolean,
) => {
  "worklet";
  const colors = repeatFirst ? [...stops, stops[0]] : stops;
  const lastIndex = Math.max(1, colors.length - 1);
  return {
    colors: colors.map((stop) => colorWithOpacity(stop, opacity)),
    positions: colors.map((_, index) => index / lastIndex),
  };
};

export interface BoxArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const drawFill = (
  canvas: SkCanvas,
  layer: CosmeticFillLayer,
  area: BoxArea,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const { stops } = layer;
  if (!stops.length) return;
  const opacity = animationOpacity(layer.animation, timeMs, animate);
  const angle = layer.angle ?? 90;
  const { x, y, width, height } = area;
  const rect = Skia.XYWHRect(x, y, width, height);
  const paint = Skia.Paint();
  if (stops.length === 1) {
    paint.setColor(colorWithOpacity(stops[0], opacity));
    canvas.drawRect(rect, paint);
    return;
  }
  const animation = animate ? layer.animation : null;
  if (animation?.type === "flow") {
    const progress = cycleProgress(timeMs, animation.durationMs);
    const innerWidth = width * 3;
    const tile = innerWidth * 0.333334;
    const startX = x - width + progress * 0.5 * (innerWidth - tile);
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const { colors, positions } = gradientColors(stops, opacity, true);
    paint.setShader(
      Skia.Shader.MakeLinearGradient(
        Skia.Point(startX, centerY),
        Skia.Point(startX + tile, centerY),
        colors,
        positions,
        TileMode.Repeat,
      ),
    );
    canvas.save();
    canvas.clipRect(rect, ClipOp.Intersect, false);
    canvas.rotate(angle - 90, centerX, centerY);
    canvas.drawRect(
      Skia.XYWHRect(centerX - HUGE, centerY - HUGE, HUGE * 2, HUGE * 2),
      paint,
    );
    canvas.restore();
    return;
  }
  const points =
    animation?.type === "shift"
      ? cssGradientPoints(
          angle,
          x -
            shiftPosition(cycleProgress(timeMs, animation.durationMs)) *
              2 *
              width,
          y - height,
          width * 3,
          height * 3,
        )
      : cssGradientPoints(angle, x, y, width, height);
  const { colors, positions } = gradientColors(stops, opacity, false);
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      points.start,
      points.end,
      colors,
      positions,
      TileMode.Clamp,
    ),
  );
  canvas.drawRect(rect, paint);
};

export const drawShimmerBand = (
  canvas: SkCanvas,
  color: string,
  bandWidthFraction: number,
  angle: number,
  durationMs: number,
  area: BoxArea,
  timeMs: number,
) => {
  "worklet";
  const offset = shimmerOffset(cycleProgress(timeMs, durationMs));
  const bandWidth = bandWidthFraction * area.width;
  const bandHeight = area.height * 3;
  const centerX = area.x + area.width / 2 + offset * area.width;
  const centerY = area.y + area.height / 2;
  const paint = Skia.Paint();
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      Skia.Point(centerX - bandWidth / 2, centerY),
      Skia.Point(centerX + bandWidth / 2, centerY),
      [
        colorWithOpacity(color, 0),
        colorWithOpacity(color, 0.7),
        colorWithOpacity(color, 0),
      ],
      [0, 0.5, 1],
      TileMode.Clamp,
    ),
  );
  canvas.save();
  canvas.rotate(angle, centerX, centerY);
  canvas.drawRect(
    Skia.XYWHRect(
      centerX - bandWidth / 2,
      centerY - bandHeight / 2,
      bandWidth,
      bandHeight,
    ),
    paint,
  );
  canvas.restore();
};

export const drawBoxSparkles = (
  canvas: SkCanvas,
  layer: Extract<CosmeticLayer, { type: "sparkles" }>,
  area: BoxArea,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const random = seededRandom(layer.seed ?? 1);
  const twinkles = animate && layer.animation?.type === "twinkle";
  for (let index = 0; index < layer.count; index++) {
    const centerX = area.x + (0.03 + random() * 0.94) * area.width;
    const centerY = area.y + (0.1 + random() * 0.8) * area.height;
    const scale = 0.6 + random() * 0.6;
    const timing = sparkleTiming(layer.animation?.durationMs, random);
    drawSparkle(
      canvas,
      {
        centerX,
        centerY,
        width: layer.size * BOX_SPARKLE_WIDTH_SCALE * scale * area.width,
        color: layer.color,
        ...timing,
      },
      timeMs,
      twinkles,
    );
  }
};

const drawProfileEffectWash = (
  canvas: SkCanvas,
  layer: CosmeticFillLayer,
  area: BoxArea,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const washHeight = Math.max(1, area.height * PROFILE_EFFECT_WASH_HEIGHT);
  const washArea = {
    x: area.x,
    y: area.y,
    width: area.width,
    height: washHeight,
  };
  const bounds = Skia.XYWHRect(area.x, area.y, area.width, washHeight);
  const layerPaint = Skia.Paint();
  layerPaint.setAlphaf(PROFILE_EFFECT_WASH_OPACITY);
  canvas.saveLayer(layerPaint, bounds);
  drawFill(canvas, layer, washArea, timeMs, animate);
  const fade = Skia.Paint();
  fade.setBlendMode(BlendMode.DstIn);
  fade.setShader(
    Skia.Shader.MakeLinearGradient(
      Skia.Point(0, area.y),
      Skia.Point(0, area.y + washHeight),
      [Skia.Color("black"), Skia.Color("transparent")],
      [0, 1],
      TileMode.Clamp,
    ),
  );
  canvas.drawRect(bounds, fade);
  canvas.restore();
};

export type BoxKind = "nameplate" | "profileEffect";

export const drawBoxLayers = (
  canvas: SkCanvas,
  layers: CosmeticLayer[],
  kind: BoxKind,
  width: number,
  height: number,
  radius: number,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const area = { x: 0, y: 0, width, height };
  canvas.save();
  canvas.clipRRect(
    roundedRect(0, 0, width, height, radius),
    ClipOp.Intersect,
    true,
  );
  for (const layer of layers) {
    if (layer.type === "fill") {
      if (kind === "nameplate") drawFill(canvas, layer, area, timeMs, animate);
      else drawProfileEffectWash(canvas, layer, area, timeMs, animate);
    } else if (layer.type === "sparkles") {
      drawBoxSparkles(canvas, layer, area, timeMs, animate);
    } else if (layer.type === "shimmer" && animate) {
      drawShimmerBand(
        canvas,
        layer.color,
        layer.width,
        layer.angle ?? 20,
        layer.durationMs,
        area,
        timeMs,
      );
    }
  }
  canvas.restore();
};

export const drawNameplateOverlay = (
  canvas: SkCanvas,
  width: number,
  height: number,
  radius: number,
  dark: boolean,
) => {
  "worklet";
  canvas.save();
  canvas.clipRRect(
    roundedRect(0, 0, width, height, radius),
    ClipOp.Intersect,
    true,
  );
  const shade = dark ? "black" : "white";
  const alphas = dark ? [0.55, 0.25, 0] : [0.65, 0.3, 0];
  const fade = Skia.Paint();
  fade.setShader(
    Skia.Shader.MakeLinearGradient(
      Skia.Point(0, 0),
      Skia.Point(width, 0),
      alphas.map((alpha) => colorWithOpacity(shade, alpha)),
      [0, 0.55, 1],
      TileMode.Clamp,
    ),
  );
  const rect = Skia.XYWHRect(0, 0, width, height);
  canvas.drawRect(rect, fade);
  canvas.restore();
};

const FRAME_SPARKLE_SCALE = 1.5;
const FRAME_SPARKLE_MAX_GROWTH = 1.2;
const FRAME_SPARKLE_JITTER = 0.5;
const FRAME_GLOW_SPREAD = 0.4;
const FRAME_SHIMMER_MIN_BAND = 0.04;

export const frameCardRadius = (spec: APICosmeticSpec | null | undefined) =>
  spec?.cardRadius ?? COSMETIC_FRAME_DEFAULT_CARD_RADIUS;

const outwardOffset = (offset: number | null | undefined, unit: number) => {
  "worklet";
  return Math.max(0, offset ?? 0) * unit;
};

const frameRingThickness = (layer: CosmeticRingLayer, unit: number) => {
  "worklet";
  return Math.max(1, layer.thickness * unit);
};

const frameOrbitOutset = (layer: CosmeticOrbitLayer, unit: number) => {
  "worklet";
  return outwardOffset(layer.offset, unit) + orbitDotSize(layer, unit) / 2;
};

export const frameImageOutset = (unit: number) => {
  "worklet";
  return (
    COSMETIC_FRAME_IMAGE_OUTSET *
    COSMETIC_FRAME_IMAGE_SCALE *
    (unit / COSMETIC_FRAME_UNIT)
  );
};

const frameLayerReach = (layer: CosmeticLayer, unit: number) => {
  if (layer.type === "ring")
    return outwardOffset(layer.offset, unit) + frameRingThickness(layer, unit);
  if (layer.type === "glow") return layer.blur * unit * (1 + FRAME_GLOW_SPREAD);
  if (layer.type === "orbit")
    return frameOrbitOutset(layer, unit) + orbitDotSize(layer, unit) / 2;
  if (layer.type === "sparkles")
    return (
      layer.size * unit * FRAME_SPARKLE_SCALE * FRAME_SPARKLE_MAX_GROWTH +
      layer.size * unit * FRAME_SPARKLE_JITTER
    );
  if (layer.type === "image") return frameImageOutset(unit);
  return 0;
};

export const frameReach = (spec: APICosmeticSpec, unit: number) =>
  Math.ceil(
    Math.max(0, ...spec.layers.map((layer) => frameLayerReach(layer, unit))),
  );

export const frameShimmerBand = (spec: APICosmeticSpec, unit: number) =>
  Math.max(
    FRAME_SHIMMER_MIN_BAND * unit,
    ...spec.layers.map((layer) =>
      layer.type === "shimmer" || layer.type === "glow"
        ? 0
        : frameLayerReach(layer, unit),
    ),
  );

export interface FrameCard {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

const expandCard = (card: FrameCard, amount: number) => {
  "worklet";
  return roundedRect(
    card.x - amount,
    card.y - amount,
    card.width + amount * 2,
    card.height + amount * 2,
    Math.max(0, card.radius + amount),
  );
};

const perimeterPoint = (box: FrameCard, fraction: number) => {
  "worklet";
  const radius = Math.min(box.radius, box.width / 2, box.height / 2);
  const straightX = Math.max(0, box.width - radius * 2);
  const straightY = Math.max(0, box.height - radius * 2);
  const arc = (radius * Math.PI) / 2;
  const total = (straightX + straightY) * 2 + arc * 4;
  if (total <= 0)
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  let distance = (((fraction % 1) + 1) % 1) * total;
  const left = box.x;
  const top = box.y;
  const right = box.x + box.width;
  const bottom = box.y + box.height;
  const corner = (
    centerX: number,
    centerY: number,
    start: number,
    along: number,
  ) => {
    const angle = start + (along / Math.max(arc, 1e-6)) * (Math.PI / 2);
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
    };
  };
  const lengths = [
    straightX,
    arc,
    straightY,
    arc,
    straightX,
    arc,
    straightY,
    arc,
  ];
  for (let segment = 0; segment < lengths.length; segment++) {
    if (distance <= lengths[segment]) {
      switch (segment) {
        case 0:
          return { x: left + radius + distance, y: top };
        case 1:
          return corner(right - radius, top + radius, -Math.PI / 2, distance);
        case 2:
          return { x: right, y: top + radius + distance };
        case 3:
          return corner(right - radius, bottom - radius, 0, distance);
        case 4:
          return { x: right - radius - distance, y: bottom };
        case 5:
          return corner(left + radius, bottom - radius, Math.PI / 2, distance);
        case 6:
          return { x: left, y: bottom - radius - distance };
        default:
          return corner(left + radius, top + radius, Math.PI, distance);
      }
    }
    distance -= lengths[segment];
  }
  return { x: left + radius, y: top };
};

export const drawFrameGlow = (
  canvas: SkCanvas,
  layers: CosmeticLayer[],
  card: FrameCard,
  unit: number,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const shape = roundedRect(
    card.x,
    card.y,
    card.width,
    card.height,
    card.radius,
  );
  for (const layer of layers) {
    if (layer.type !== "glow") continue;
    drawGlow(
      canvas,
      shape,
      layer.blur * unit,
      layer.color,
      animationOpacity(layer.animation, timeMs, animate),
    );
  }
};

export const drawFrameLayers = (
  canvas: SkCanvas,
  layers: CosmeticLayer[],
  card: FrameCard,
  unit: number,
  shimmerBand: number,
  timeMs: number,
  animate: boolean,
) => {
  "worklet";
  const centerX = card.x + card.width / 2;
  const centerY = card.y + card.height / 2;
  for (const layer of layers) {
    if (layer.type === "ring") {
      const thickness = frameRingThickness(layer, unit);
      const outset = outwardOffset(layer.offset, unit) + thickness;
      drawRing(
        canvas,
        {
          layer,
          outer: expandCard(card, outset),
          inner: expandCard(card, outset - thickness),
          centerX,
          centerY,
        },
        timeMs,
        animate,
      );
    } else if (layer.type === "orbit") {
      const outset = frameOrbitOutset(layer, unit);
      const pathBox = {
        x: card.x - outset,
        y: card.y - outset,
        width: card.width + outset * 2,
        height: card.height + outset * 2,
        radius: Math.max(0, card.radius + outset),
      };
      const dotSize = orbitDotSize(layer, unit);
      const { animation } = layer;
      const travel =
        animate && animation?.type === "rotate"
          ? cycleProgress(timeMs, animation.durationMs)
          : 0;
      const opacity = animationOpacity(animation, timeMs, animate);
      for (let index = 0; index < layer.count; index++) {
        const point = perimeterPoint(pathBox, index / layer.count + travel);
        drawDot(canvas, point.x, point.y, dotSize, layer.color, opacity);
      }
    } else if (layer.type === "sparkles") {
      const random = seededRandom(layer.seed ?? 1);
      const twinkles = animate && layer.animation?.type === "twinkle";
      const jitter = layer.size * unit * FRAME_SPARKLE_JITTER;
      for (let index = 0; index < layer.count; index++) {
        const side = Math.floor(random() * 4);
        const along = random();
        const scale = 0.6 + random() * 0.6;
        const width = layer.size * unit * FRAME_SPARKLE_SCALE * scale;
        const shift = width / 2 + random() * jitter;
        const timing = sparkleTiming(layer.animation?.durationMs, random);
        const position =
          side === 0
            ? { x: card.x + along * card.width, y: card.y - shift }
            : side === 1
              ? {
                  x: card.x + card.width + shift,
                  y: card.y + along * card.height,
                }
              : side === 2
                ? {
                    x: card.x + along * card.width,
                    y: card.y + card.height + shift,
                  }
                : { x: card.x - shift, y: card.y + along * card.height };
        drawSparkle(
          canvas,
          {
            centerX: position.x,
            centerY: position.y,
            width,
            color: layer.color,
            ...timing,
          },
          timeMs,
          twinkles,
        );
      }
    } else if (layer.type === "shimmer" && animate) {
      const outer = expandCard(card, shimmerBand);
      canvas.save();
      canvas.clipPath(
        bandPath(
          outer,
          roundedRect(card.x, card.y, card.width, card.height, card.radius),
        ),
        ClipOp.Intersect,
        true,
      );
      drawShimmerBand(
        canvas,
        layer.color,
        layer.width,
        layer.angle ?? 20,
        layer.durationMs,
        {
          x: outer.rect.x,
          y: outer.rect.y,
          width: outer.rect.width,
          height: outer.rect.height,
        },
        timeMs,
      );
      canvas.restore();
    }
  }
};

export const drawNineSlice = (
  canvas: SkCanvas,
  image: SkImage,
  destination: BoxArea,
  border: number,
) => {
  "worklet";
  const sourceWidth = image.width();
  const sourceHeight = image.height();
  const slice = Math.min(
    COSMETIC_FRAME_IMAGE_SLICE,
    Math.floor(sourceWidth / 2),
    Math.floor(sourceHeight / 2),
  );
  if (slice <= 0 || border <= 0) return;
  const middleWidth = sourceWidth - slice * 2;
  const middleHeight = sourceHeight - slice * 2;
  const left = destination.x;
  const top = destination.y;
  const right = left + destination.width;
  const bottom = top + destination.height;
  const innerWidth = Math.max(0, destination.width - border * 2);
  const innerHeight = Math.max(0, destination.height - border * 2);
  const cornerScale = border / slice;
  const tileCount = (length: number, tile: number) => {
    if (length <= 0 || tile <= 0) return 0;
    return Math.max(1, Math.round(length / (tile * cornerScale)));
  };
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  const draw = (
    sourceX: number,
    sourceY: number,
    sourceW: number,
    sourceH: number,
    destX: number,
    destY: number,
    destW: number,
    destH: number,
  ) => {
    if (sourceW <= 0 || sourceH <= 0 || destW <= 0 || destH <= 0) return;
    canvas.drawImageRect(
      image,
      Skia.XYWHRect(sourceX, sourceY, sourceW, sourceH),
      Skia.XYWHRect(destX, destY, destW, destH),
      paint,
    );
  };
  draw(0, 0, slice, slice, left, top, border, border);
  draw(
    sourceWidth - slice,
    0,
    slice,
    slice,
    right - border,
    top,
    border,
    border,
  );
  draw(
    0,
    sourceHeight - slice,
    slice,
    slice,
    left,
    bottom - border,
    border,
    border,
  );
  draw(
    sourceWidth - slice,
    sourceHeight - slice,
    slice,
    slice,
    right - border,
    bottom - border,
    border,
    border,
  );
  const horizontalTiles = tileCount(innerWidth, middleWidth);
  const horizontalTile = horizontalTiles ? innerWidth / horizontalTiles : 0;
  for (let index = 0; index < horizontalTiles; index++) {
    const destX = left + border + index * horizontalTile;
    draw(slice, 0, middleWidth, slice, destX, top, horizontalTile, border);
    draw(
      slice,
      sourceHeight - slice,
      middleWidth,
      slice,
      destX,
      bottom - border,
      horizontalTile,
      border,
    );
  }
  const verticalTiles = tileCount(innerHeight, middleHeight);
  const verticalTile = verticalTiles ? innerHeight / verticalTiles : 0;
  for (let index = 0; index < verticalTiles; index++) {
    const destY = top + border + index * verticalTile;
    draw(0, slice, slice, middleHeight, left, destY, border, verticalTile);
    draw(
      sourceWidth - slice,
      slice,
      slice,
      middleHeight,
      right - border,
      destY,
      border,
      verticalTile,
    );
  }
};

export const frameImageBorder = (unit: number) => {
  "worklet";
  return (
    COSMETIC_FRAME_IMAGE_SLICE *
    COSMETIC_FRAME_IMAGE_SCALE *
    (unit / COSMETIC_FRAME_UNIT)
  );
};
