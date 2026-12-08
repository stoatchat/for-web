import { describe, expect, test } from "vitest";

import {
  computeSwipeVelocity,
  getOutwardSwipeOffset,
  getSignedTranslateX,
  shouldDismissSideSheet,
  shouldStartSideSheetSwipe,
} from "./sideSheetSwipe";

describe("getOutwardSwipeOffset", () => {
  test("tracks rightward movement in LTR and clamps leftward movement to 0", () => {
    expect(getOutwardSwipeOffset(48, false)).toBe(48);
    expect(getOutwardSwipeOffset(-20, false)).toBe(0);
  });

  test("tracks leftward movement in RTL and clamps rightward movement to 0", () => {
    expect(getOutwardSwipeOffset(-48, true)).toBe(48);
    expect(getOutwardSwipeOffset(20, true)).toBe(0);
  });
});

describe("getSignedTranslateX", () => {
  test("returns positive translate in LTR and negative translate in RTL", () => {
    expect(getSignedTranslateX(60, false)).toBe(60);
    expect(getSignedTranslateX(60, true)).toBe(-60);
    expect(Object.is(getSignedTranslateX(0, true), 0)).toBe(true);
  });
});

describe("shouldStartSideSheetSwipe", () => {
  test("stays pending within threshold", () => {
    expect(shouldStartSideSheetSwipe({ dx: 8, dy: 2, isRtl: false })).toBe(
      "pending",
    );
    expect(shouldStartSideSheetSwipe({ dx: -8, dy: 2, isRtl: true })).toBe(
      "pending",
    );
  });

  test("starts on outward horizontal movement past threshold", () => {
    expect(shouldStartSideSheetSwipe({ dx: 14, dy: 4, isRtl: false })).toBe(
      "start",
    );
    expect(shouldStartSideSheetSwipe({ dx: -14, dy: 4, isRtl: true })).toBe(
      "start",
    );
  });

  test("rejects vertical scroll gestures", () => {
    expect(shouldStartSideSheetSwipe({ dx: 4, dy: 14, isRtl: false })).toBe(
      "reject",
    );
    expect(shouldStartSideSheetSwipe({ dx: 12, dy: -12, isRtl: false })).toBe(
      "reject",
    );
  });

  test("rejects inward horizontal movement", () => {
    expect(shouldStartSideSheetSwipe({ dx: -14, dy: 2, isRtl: false })).toBe(
      "reject",
    );
    expect(shouldStartSideSheetSwipe({ dx: 14, dy: 2, isRtl: true })).toBe(
      "reject",
    );
  });
});

describe("computeSwipeVelocity", () => {
  test("computes positive outward velocity in LTR and RTL", () => {
    expect(
      computeSwipeVelocity({
        currentX: 160,
        currentTime: 140,
        prevX: 100,
        prevTime: 100,
        lastTime: 120,
        isRtl: false,
      }),
    ).toBeCloseTo(1.5);

    expect(
      computeSwipeVelocity({
        currentX: 40,
        currentTime: 140,
        prevX: 100,
        prevTime: 100,
        lastTime: 120,
        isRtl: true,
      }),
    ).toBeCloseTo(1.5);
  });

  test("returns 0 when the finger paused before release or dt is non-positive", () => {
    expect(
      computeSwipeVelocity({
        currentX: 160,
        currentTime: 300,
        prevX: 100,
        prevTime: 100,
        lastTime: 120,
        isRtl: false,
      }),
    ).toBe(0);

    expect(
      computeSwipeVelocity({
        currentX: 160,
        currentTime: 100,
        prevX: 100,
        prevTime: 100,
        lastTime: 100,
        isRtl: false,
      }),
    ).toBe(0);
  });
});

describe("shouldDismissSideSheet", () => {
  test("dismisses when dragged past 30% of the sheet width", () => {
    expect(
      shouldDismissSideSheet({ offset: 121, width: 400, velocity: 0 }),
    ).toBe(true);
    expect(
      shouldDismissSideSheet({ offset: 120, width: 400, velocity: 0 }),
    ).toBe(false);
  });

  test("dismisses on a fast outward flick past minimum flick distance", () => {
    expect(
      shouldDismissSideSheet({ offset: 30, width: 400, velocity: 0.6 }),
    ).toBe(true);
    expect(
      shouldDismissSideSheet({ offset: 16, width: 400, velocity: 0.6 }),
    ).toBe(false);
  });

  test("cancels dismiss when flicking back open", () => {
    expect(
      shouldDismissSideSheet({ offset: 250, width: 400, velocity: -0.6 }),
    ).toBe(false);
  });
});
