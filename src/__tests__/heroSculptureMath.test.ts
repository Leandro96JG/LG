import { describe, expect, it } from 'vitest';
import {
  clampDragBounds,
  clampDragOffset,
  computeMobileLayerTransforms,
  computeScrollPose,
  createInitialPiecePhysicsState,
  PIECE_CONFIG,
  REST_BEFORE_RETURN_SECONDS,
  stepPiecePhysics,
  stepSpring3D,
  type PiecePhysicsState,
  type SculpturePieceId,
} from '@/lib/heroSculptureMath';

describe('heroSculptureMath', () => {
  it('computes assembled pose at rest and distinct exploded poses on scroll', () => {
    const pieces: SculpturePieceId[] = ['letter-l', 'letter-g', 'peel-flap', 'reg-target'];

    for (const id of pieces) {
      const rest = computeScrollPose(id, 0, 0);
      expect(rest.position).toEqual([0, 0, 0]);
      expect(rest.rotation).toEqual([0, 0, 0]);

      const exploded = computeScrollPose(id, 1, 0);
      expect(exploded.position).not.toEqual([0, 0, 0]);
      expect(exploded.rotation).not.toEqual([0, 0, 0]);
    }
  });

  it('clamps extreme drag offsets softly inside bounds', () => {
    const clamped = clampDragOffset(99, -99, 1.5, 1.2);
    expect(clamped.x).toBeGreaterThan(1.0);
    expect(clamped.x).toBeLessThanOrEqual(1.5);
    expect(clamped.y).toBeLessThan(-0.8);
    expect(clamped.y).toBeGreaterThanOrEqual(-1.2);
  });

  it('simulates full drop -> bounce -> brief rest -> magnetic return lifecycle', () => {
    const floorY = -1.2;
    let state: PiecePhysicsState = {
      ...createInitialPiecePhysicsState([0.4, 0.8, 0.1]),
      phase: 'falling',
      velocity: [1.1, 0.3, 0],
      angularVelocity: [0.5, 1.4, -0.8],
    };

    let sawBounceOrFall = false;
    let sawResting = false;
    let sawReturning = false;

    for (let i = 0; i < 420; i += 1) {
      state = stepPiecePhysics(state, 'letter-g', [0, 0, 0], [0, 0, 0], floorY, 1 / 60);
      if (state.phase === 'falling') sawBounceOrFall = true;
      if (state.phase === 'resting') sawResting = true;
      if (state.phase === 'returning') sawReturning = true;
      if (state.phase === 'assembled') break;
    }

    expect(sawBounceOrFall).toBe(true);
    expect(sawResting).toBe(true);
    expect(sawReturning).toBe(true);
    expect(state.phase).toBe('assembled');
    expect(Math.hypot(state.position[0], state.position[1], state.position[2])).toBeLessThan(0.01);
  });

  it('waits approximately REST_BEFORE_RETURN_SECONDS before initiating magnetic return', () => {
    const floorY = -1.0;
    let state: PiecePhysicsState = {
      ...createInitialPiecePhysicsState([0.2, floorY, 0]),
      phase: 'resting',
      restTimer: 0,
    };

    state = stepPiecePhysics(state, 'letter-l', [0, 0, 0], [0, 0, 0], floorY, 0.3);
    expect(state.phase).toBe('resting');

    // Step across the rest threshold in safe increments
    const stepsNeeded = Math.ceil(REST_BEFORE_RETURN_SECONDS / 0.04) + 2;
    for (let i = 0; i < stepsNeeded; i += 1) {
      state = stepPiecePhysics(state, 'letter-l', [0, 0, 0], [0, 0, 0], floorY, 0.04);
      if (state.phase === 'returning') break;
    }

    expect(state.phase).toBe('returning');
    expect(state.velocity[1]).toBeGreaterThan(0.5);
  });

  it('remains stable under large dt spikes in stepSpring3D', () => {
    const cfg = PIECE_CONFIG['peel-flap'].spring;
    let pos: [number, number, number] = [1.5, -1.2, 0.8];
    let vel: [number, number, number] = [4, -3, 2];

    for (let i = 0; i < 120; i += 1) {
      const next = stepSpring3D(pos, vel, [0, 0, 0], cfg.stiffness, cfg.damping, 0.5);
      pos = next.pos;
      vel = next.vel;
      expect(Number.isFinite(pos[0])).toBe(true);
      expect(Number.isFinite(pos[1])).toBe(true);
      expect(Number.isFinite(pos[2])).toBe(true);
    }

    expect(Math.hypot(pos[0], pos[1], pos[2])).toBeLessThan(0.02);
  });

  it('supports asymmetric full-width drag bounds behind editorial content', () => {
    const leftClamped = clampDragBounds(-99, 99, -5.2, 1.8, -2.0, 1.9);
    expect(leftClamped.x).toBeGreaterThanOrEqual(-5.2);
    expect(leftClamped.x).toBeLessThan(-4.0);
    expect(leftClamped.y).toBeLessThanOrEqual(1.9);
    expect(leftClamped.y).toBeGreaterThan(1.4);
  });

  it('keeps dropped pieces resting loose behind content when autoReturn is false', () => {
    const floorY = -1.3;
    let state: PiecePhysicsState = {
      ...createInitialPiecePhysicsState([-3.2, 0.4, 0]),
      phase: 'falling',
      velocity: [-2.0, -0.5, 0],
    };

    for (let i = 0; i < 360; i += 1) {
      state = stepPiecePhysics(
        state,
        'letter-g',
        [0, 0, 0],
        [0, 0, 0],
        floorY,
        1 / 60,
        { autoReturn: false, minX: -5.0, maxX: 1.6 },
      );
    }

    expect(state.phase).toBe('resting');
    expect(state.position[1]).toBe(floorY);
    expect(state.position[0]).toBeGreaterThanOrEqual(-5.0);
    expect(state.position[0]).toBeLessThan(-2.5);
  });

  it('bounces off horizontal studio bounds while falling', () => {
    const floorY = -2.0;
    let state: PiecePhysicsState = {
      ...createInitialPiecePhysicsState([-4.8, 0.5, 0]),
      phase: 'falling',
      velocity: [-5.0, 0, 0],
    };

    state = stepPiecePhysics(
      state,
      'letter-l',
      [0, 0, 0],
      [0, 0, 0],
      floorY,
      0.05,
      { minX: -4.9, maxX: 1.5 },
    );

    expect(state.position[0]).toBeGreaterThanOrEqual(-4.9);
    expect(state.velocity[0]).toBeGreaterThan(0);
  });

  it('separates and clamps mobile 2.5D layers safely', () => {
    const collapsed = computeMobileLayerTransforms(0, 0, 0, false);
    const expanded = computeMobileLayerTransforms(0.5, 5, -5, true);

    expect(expanded.cardRotY).toBe(11);
    expect(expanded.cardRotX).toBeLessThanOrEqual(6);
    expect(expanded.layers['letter-l'].tx).toBeLessThan(collapsed.layers['letter-l'].tx);
    expect(expanded.layers['peel-flap'].tz).toBeGreaterThan(collapsed.layers['peel-flap'].tz);
  });

  it('computes mobile ghost silhouette opacity, dynamic paper shadow, and clamped settleProgress', () => {
    const rest = computeMobileLayerTransforms(0, 0, 0, false, 0);
    expect(rest.factor).toBe(0);
    expect(rest.ghostOpacity).toBeLessThanOrEqual(0.1);
    expect(rest.shadow.opacity).toBeGreaterThan(0.18);

    const settling = computeMobileLayerTransforms(0, 0, 0, false, 1);
    expect(settling.ghostOpacity).toBeGreaterThan(0.4);
    expect(settling.shadow.opacity).toBeLessThan(rest.shadow.opacity);
    expect(settling.shadow.ty).toBeGreaterThan(rest.shadow.ty);

    const expanded = computeMobileLayerTransforms(0.5, 0.6, -0.4, true, 0);
    expect(expanded.ghostOpacity).toBeGreaterThan(0.55);
    expect(expanded.shadow.opacity).toBeLessThan(rest.shadow.opacity);
    expect(expanded.shadow.ty).toBeGreaterThan(rest.shadow.ty);

    const clampedHigh = computeMobileLayerTransforms(0, 0, 0, false, 5);
    expect(clampedHigh).toEqual(settling);

    const clampedLow = computeMobileLayerTransforms(0, 0, 0, false, -3);
    expect(clampedLow).toEqual(rest);
  });
});
