const sampleBezier = (first: number, second: number, progress: number) => {
  "worklet";
  const inverse = 1 - progress;
  return (
    3 * inverse * inverse * progress * first +
    3 * inverse * progress * progress * second +
    progress * progress * progress
  );
};

export const cubicBezier = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  progress: number,
) => {
  "worklet";
  const target = Math.min(1, Math.max(0, progress));
  let lower = 0;
  let upper = 1;
  let guess = target;
  for (let step = 0; step < 24; step++) {
    const sampled = sampleBezier(x1, x2, guess);
    if (Math.abs(sampled - target) < 1e-5) break;
    if (sampled < target) lower = guess;
    else upper = guess;
    guess = (lower + upper) / 2;
  }
  return sampleBezier(y1, y2, guess);
};

export const easeInOut = (progress: number) => {
  "worklet";
  return cubicBezier(0.42, 0, 0.58, 1, progress);
};

export const cycleProgress = (
  timeMs: number,
  durationMs: number,
  delayMs = 0,
) => {
  "worklet";
  if (durationMs <= 0) return 0;
  const elapsed = (timeMs - delayMs) % durationMs;
  return (elapsed < 0 ? elapsed + durationMs : elapsed) / durationMs;
};

const easedSegment = (
  progress: number,
  start: number,
  end: number,
  from: number,
  to: number,
) => {
  "worklet";
  const local = Math.min(1, Math.max(0, (progress - start) / (end - start)));
  return from + (to - from) * easeInOut(local);
};

export const pulseOpacity = (progress: number) => {
  "worklet";
  return progress < 0.5
    ? easedSegment(progress, 0, 0.5, 1, 0.55)
    : easedSegment(progress, 0.5, 1, 0.55, 1);
};

export const twinkle = (progress: number) => {
  "worklet";
  const amount =
    progress < 0.5
      ? easedSegment(progress, 0, 0.5, 0, 1)
      : easedSegment(progress, 0.5, 1, 1, 0);
  return {
    opacity: amount,
    scale: 0.3 + 0.7 * amount,
    rotationDegrees: 45 * amount,
  };
};

export const shimmerOffset = (progress: number) => {
  "worklet";
  return progress < 0.6 ? easedSegment(progress, 0, 0.6, -1, 1) : 1;
};

export const shiftPosition = (progress: number) => {
  "worklet";
  return progress < 0.5
    ? easedSegment(progress, 0, 0.5, 0, 1)
    : easedSegment(progress, 0.5, 1, 1, 0);
};

export const seededRandom = (seed: number) => {
  "worklet";
  let state = seed >>> 0 || 1;
  return () => {
    "worklet";
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};

export const sparkleTiming = (
  baseDurationMs: number | undefined,
  random: () => number,
) => {
  "worklet";
  const base = baseDurationMs ?? 2000;
  const durationMs = Math.round(base * (0.6 + random() * 0.8));
  return { durationMs, delayMs: -Math.round(random() * durationMs) };
};
