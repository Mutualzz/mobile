export const ACTIVE_X = 14;
export const FAIL_Y = 12;
export const FLICK_VELOCITY = 600;
export const PROJECTION_SECONDS = 0.12;
export const CARD_HAIRLINE_OPACITY = 0.25;

export const SPRING = {
  mass: 1,
  stiffness: 400,
  damping: 40,
  overshootClamping: true,
} as const;

export function getPanelWidth(windowWidth: number) {
  return Math.max(0, windowWidth);
}

export const ACCESSIBILITY_FOCUS_DELAY_MS = 120;
