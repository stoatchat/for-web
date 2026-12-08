/** Minimum horizontal travel in pixels before a touch gesture becomes a swipe */
export const SWIPE_START_THRESHOLD = 10;

/** Fraction of the sheet width that must be dragged to dismiss on release */
export const DISMISS_WIDTH_RATIO = 0.3;

/** Minimum outward flick velocity (px/ms) to dismiss regardless of distance */
export const DISMISS_VELOCITY_THRESHOLD = 0.4;

/** Minimum outward travel (px) required for a fast flick to dismiss */
export const MIN_FLICK_DISTANCE = 24;

/** Maximum time (ms) since the last pointer move for flick velocity to count */
export const VELOCITY_MAX_AGE_MS = 100;

/** Minimum interval (ms) between velocity samples to smooth high-frequency moves */
export const VELOCITY_SAMPLE_INTERVAL_MS = 20;

/**
 * Clamp horizontal pointer delta to outward (dismiss-direction) distance in pixels.
 */
export function getOutwardSwipeOffset(deltaX: number, isRtl: boolean): number {
  return Math.max(0, deltaX * (isRtl ? -1 : 1));
}

/**
 * Convert an outward swipe distance into a signed CSS translateX value.
 */
export function getSignedTranslateX(offset: number, isRtl: boolean): number {
  if (offset === 0) return 0;
  return offset * (isRtl ? -1 : 1);
}

/**
 * Determine whether an initial touch movement should engage, reject, or keep waiting.
 */
export function shouldStartSideSheetSwipe(params: {
  dx: number;
  dy: number;
  isRtl: boolean;
}): "start" | "reject" | "pending" {
  const outwardDx = params.dx * (params.isRtl ? -1 : 1);
  const absDx = Math.abs(params.dx);
  const absDy = Math.abs(params.dy);

  if (absDy > SWIPE_START_THRESHOLD && absDy >= absDx) {
    return "reject";
  }
  if (outwardDx < -SWIPE_START_THRESHOLD && absDx > absDy) {
    return "reject";
  }
  if (outwardDx > SWIPE_START_THRESHOLD && absDx > absDy) {
    return "start";
  }
  return "pending";
}

/**
 * Compute outward swipe velocity in px/ms, returning 0 if the gesture paused before release.
 */
export function computeSwipeVelocity(params: {
  currentX: number;
  currentTime: number;
  prevX: number;
  prevTime: number;
  lastTime: number;
  isRtl: boolean;
}): number {
  if (params.currentTime - params.lastTime > VELOCITY_MAX_AGE_MS) {
    return 0;
  }

  const dt = params.currentTime - params.prevTime;
  if (dt <= 0) return 0;

  const dir = params.isRtl ? -1 : 1;
  return ((params.currentX - params.prevX) * dir) / dt;
}

/**
 * Decide whether releasing a side sheet swipe should close it.
 */
export function shouldDismissSideSheet(params: {
  offset: number;
  width: number;
  velocity: number;
}): boolean {
  if (params.velocity < -DISMISS_VELOCITY_THRESHOLD) {
    return false;
  }
  if (
    params.velocity > DISMISS_VELOCITY_THRESHOLD &&
    params.offset >= MIN_FLICK_DISTANCE
  ) {
    return true;
  }
  return params.offset > params.width * DISMISS_WIDTH_RATIO;
}

/**
 * Return true if the target or an ancestor inside the boundary handles its own touch gestures.
 */
export function hasTouchActionNone(
  target: EventTarget | null,
  boundary: HTMLElement,
): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== boundary) {
    if (getComputedStyle(el).touchAction === "none") return true;
    el = el.parentElement;
  }
  return false;
}

/**
 * Return true if a horizontally scrollable descendant inside the boundary can scroll in deltaX.
 */
export function canAncestorScrollHorizontally(
  target: EventTarget | null,
  boundary: HTMLElement,
  deltaX: number,
): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== boundary) {
    if (el.scrollWidth > el.clientWidth) {
      const style = getComputedStyle(el);
      if (style.overflowX === "auto" || style.overflowX === "scroll") {
        const maxScroll = el.scrollWidth - el.clientWidth;
        const isRtl = style.direction === "rtl";
        const atStart = isRtl ? el.scrollLeft >= 0 : el.scrollLeft <= 0;
        const atEnd = isRtl
          ? Math.abs(el.scrollLeft) >= maxScroll - 1
          : el.scrollLeft >= maxScroll - 1;
        if ((deltaX > 0 && !atStart) || (deltaX < 0 && !atEnd)) {
          return true;
        }
      }
    }
    el = el.parentElement;
  }
  return false;
}
