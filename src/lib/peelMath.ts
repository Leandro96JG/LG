export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function isQuickTap(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  thresholdPx = 8,
): boolean {
  const dx = endX - startX;
  const dy = endY - startY;
  return Math.hypot(dx, dy) <= thresholdPx;
}

/**
 * Projects pointer delta along the bottom-right -> top-left diagonal (-1, -1)
 * so dragging upward-left naturally peels the sticker corner back.
 */
export function projectDragToPeelProgress(
  startX: number,
  startY: number,
  currentX: number,
  currentY: number,
  diagonalLength: number,
  baseProgress: number,
): number {
  const safeSpan = Math.max(80, diagonalLength);
  const dx = currentX - startX;
  const dy = currentY - startY;
  // Unit vector (-1/sqrt(2), -1/sqrt(2))
  const projected = (-dx - dy) * Math.SQRT1_2;
  return clamp(baseProgress + projected / safeSpan, 0, 1);
}

export function shouldCompletePeel(
  progress: number,
  releaseVelocity: number,
  threshold = 0.3,
): boolean {
  if (progress >= threshold) return true;
  return releaseVelocity >= 0.65 && progress >= 0.16;
}

export function computeIdleCurl(elapsedSec: number): number {
  return 0.095 + Math.sin(elapsedSec * 2.1) * 0.02;
}
