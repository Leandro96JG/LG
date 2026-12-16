import { describe, expect, it } from 'vitest';
import {
  computeIdleCurl,
  isQuickTap,
  projectDragToPeelProgress,
  shouldCompletePeel,
} from '@/lib/peelMath';

describe('peelMath', () => {
  it('detects quick taps under the pixel threshold and rejects real drags', () => {
    expect(isQuickTap(100, 200, 103, 196)).toBe(true);
    expect(isQuickTap(100, 200, 100, 200)).toBe(true);
    expect(isQuickTap(100, 200, 120, 185)).toBe(false);
    expect(isQuickTap(100, 200, 100, 180, 12)).toBe(false);
  });

  it('projects diagonal up-left drag into clamped [0, 1] peel progress', () => {
    const p1 = projectDragToPeelProgress(400, 400, 250, 250, 300, 0.09);
    expect(p1).toBeGreaterThan(0.5);
    expect(p1).toBeLessThanOrEqual(1);

    // Dragging down-right clamps cleanly to >= 0
    const pBack = projectDragToPeelProgress(200, 200, 350, 350, 300, 0.09);
    expect(pBack).toBe(0);

    // Huge drag clamps at 1
    const pMax = projectDragToPeelProgress(500, 500, 0, 0, 200, 0.1);
    expect(pMax).toBe(1);
  });

  it('completes peel when progress passes threshold or release velocity is strong', () => {
    expect(shouldCompletePeel(0.35, 0)).toBe(true);
    expect(shouldCompletePeel(0.22, 0.9)).toBe(true);
    expect(shouldCompletePeel(0.18, 0.1)).toBe(false);
  });

  it('keeps idle corner curl subtly breathing within [0.07, 0.12]', () => {
    for (let t = 0; t < 10; t += 0.37) {
      const curl = computeIdleCurl(t);
      expect(curl).toBeGreaterThanOrEqual(0.07);
      expect(curl).toBeLessThanOrEqual(0.12);
    }
  });
});
