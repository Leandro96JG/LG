export type SculpturePieceId = 'letter-l' | 'letter-g' | 'peel-flap' | 'reg-target';

export type PiecePhase = 'assembled' | 'dragging' | 'falling' | 'resting' | 'returning';

export type Vec3Tuple = readonly [number, number, number];
export type MutableVec3 = [number, number, number];

export interface PieceConfig {
  readonly explodeOffset: Vec3Tuple;
  readonly explodeRotation: Vec3Tuple;
  readonly dragBounds: { readonly maxX: number; readonly maxY: number };
  readonly floorYOffset: number;
  readonly hoverLiftZ: number;
  readonly spring: { readonly stiffness: number; readonly damping: number };
}

export interface PiecePhysicsState {
  readonly phase: PiecePhase;
  readonly position: MutableVec3;
  readonly velocity: MutableVec3;
  readonly rotation: MutableVec3;
  readonly angularVelocity: MutableVec3;
  readonly restTimer: number;
  readonly fallTimer: number;
}

export interface MobileLayerTransform {
  readonly tx: number;
  readonly ty: number;
  readonly tz: number;
  readonly rotZ: number;
  readonly scale: number;
}

export interface MobileShadowTransform {
  readonly tx: number;
  readonly ty: number;
  readonly opacity: number;
  readonly scale: number;
}

export interface MobileSpecimenTransforms {
  readonly cardRotX: number;
  readonly cardRotY: number;
  readonly factor: number;
  readonly ghostOpacity: number;
  readonly shadow: MobileShadowTransform;
  readonly layers: Record<SculpturePieceId, MobileLayerTransform>;
}

export interface StepPiecePhysicsOptions {
  readonly autoReturn?: boolean;
  readonly minX?: number;
  readonly maxX?: number;
}

export const DROP_GRAVITY = -16.5;
export const FLOOR_RESTITUTION = 0.36;
export const FLOOR_FRICTION = 0.74;
export const REST_BEFORE_RETURN_SECONDS = 2.1;
export const MAX_SIMULATION_DT = 0.05;
export const MAX_FALL_DURATION_SECONDS = 1.4;

export const PIECE_CONFIG: Record<SculpturePieceId, PieceConfig> = {
  'letter-l': {
    explodeOffset: [-0.58, 0.08, -0.42],
    explodeRotation: [0.06, 0.28, -0.05],
    dragBounds: { maxX: 1.55, maxY: 1.25 },
    floorYOffset: -0.78,
    hoverLiftZ: 0.22,
    spring: { stiffness: 118, damping: 14.5 },
  },
  'letter-g': {
    explodeOffset: [0.38, -0.04, 0.36],
    explodeRotation: [-0.08, -0.3, 0.04],
    dragBounds: { maxX: 1.55, maxY: 1.25 },
    floorYOffset: -0.74,
    hoverLiftZ: 0.24,
    spring: { stiffness: 122, damping: 14.8 },
  },
  'peel-flap': {
    explodeOffset: [0.66, -0.34, 0.72],
    explodeRotation: [0.18, -0.38, -0.14],
    dragBounds: { maxX: 1.65, maxY: 1.3 },
    floorYOffset: -0.26,
    hoverLiftZ: 0.26,
    spring: { stiffness: 126, damping: 15.0 },
  },
  'reg-target': {
    explodeOffset: [0.55, 0.44, 0.48],
    explodeRotation: [0.14, 0.45, 0.65],
    dragBounds: { maxX: 1.65, maxY: 1.3 },
    floorYOffset: -0.22,
    hoverLiftZ: 0.22,
    spring: { stiffness: 130, damping: 15.2 },
  },
};

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep01(t: number): number {
  const x = clampNumber(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function createInitialPiecePhysicsState(
  restPosition: Vec3Tuple = [0, 0, 0],
): PiecePhysicsState {
  return {
    phase: 'assembled',
    position: [restPosition[0], restPosition[1], restPosition[2]],
    velocity: [0, 0, 0],
    rotation: [0, 0, 0],
    angularVelocity: [0, 0, 0],
    restTimer: 0,
    fallTimer: 0,
  };
}

/**
 * Computes exploded offset + target rotation from scroll progress [0..1] and manual toggle [0..1].
 */
export function computeScrollPose(
  pieceId: SculpturePieceId,
  scrollProgress: number,
  explodedToggle: number,
): { position: MutableVec3; rotation: MutableVec3 } {
  const cfg = PIECE_CONFIG[pieceId];
  const factor = smoothstep01(clampNumber(Math.max(scrollProgress, explodedToggle), 0, 1));
  if (factor === 0) {
    return {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
    };
  }
  return {
    position: [
      cfg.explodeOffset[0] * factor,
      cfg.explodeOffset[1] * factor,
      cfg.explodeOffset[2] * factor,
    ],
    rotation: [
      cfg.explodeRotation[0] * factor,
      cfg.explodeRotation[1] * factor,
      cfg.explodeRotation[2] * factor,
    ],
  };
}

/**
 * Soft rubber-band drag clamping so pieces stay framed comfortably inside the studio viewport.
 */
export function clampDragOffset(
  x: number,
  y: number,
  maxX: number,
  maxY: number,
): { x: number; y: number } {
  return clampDragBounds(x, y, -maxX, maxX, -maxY, maxY);
}

/**
 * Asymmetric soft rubber-band drag clamping so pieces can travel across the full
 * Hero width (including far left behind editorial text) without escaping off-screen.
 */
export function clampDragBounds(
  x: number,
  y: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): { x: number; y: number } {
  const safeMinX = Math.min(minX, maxX - 0.02);
  const safeMaxX = Math.max(maxX, safeMinX + 0.02);
  const safeMinY = Math.min(minY, maxY - 0.02);
  const safeMaxY = Math.max(maxY, safeMinY + 0.02);

  const softRange = (val: number, lo: number, hi: number): number => {
    const span = hi - lo;
    const cushion = span * 0.12;
    if (val >= lo + cushion && val <= hi - cushion) {
      return val;
    }
    if (val > hi - cushion) {
      const threshold = hi - cushion;
      const excess = val - threshold;
      const damped = threshold + cushion * (1 - Math.exp(-excess / (cushion * 1.4)));
      return Math.min(hi, damped);
    }
    const threshold = lo + cushion;
    const excess = threshold - val;
    const damped = threshold - cushion * (1 - Math.exp(-excess / (cushion * 1.4)));
    return Math.max(lo, damped);
  };

  return {
    x: softRange(x, safeMinX, safeMaxX),
    y: softRange(y, safeMinY, safeMaxY),
  };
}

/**
 * Frame-rate independent 3D spring integrator using semi-implicit Euler with clamped dt.
 */
export function stepSpring3D(
  pos: readonly [number, number, number],
  vel: readonly [number, number, number],
  target: readonly [number, number, number],
  stiffness: number,
  damping: number,
  dt: number,
): { pos: MutableVec3; vel: MutableVec3; settled: boolean } {
  const safeDt = clampNumber(dt, 0, MAX_SIMULATION_DT);
  if (safeDt <= 0) {
    return {
      pos: [pos[0], pos[1], pos[2]],
      vel: [vel[0], vel[1], vel[2]],
      settled: false,
    };
  }

  // Sub-step once when dt > 0.025 for extra stability under high stiffness
  const steps = safeDt > 0.025 ? 2 : 1;
  const subDt = safeDt / steps;

  let px = pos[0];
  let py = pos[1];
  let pz = pos[2];
  let vx = vel[0];
  let vy = vel[1];
  let vz = vel[2];

  for (let i = 0; i < steps; i += 1) {
    const ax = (target[0] - px) * stiffness - vx * damping;
    const ay = (target[1] - py) * stiffness - vy * damping;
    const az = (target[2] - pz) * stiffness - vz * damping;

    vx += ax * subDt;
    vy += ay * subDt;
    vz += az * subDt;

    px += vx * subDt;
    py += vy * subDt;
    pz += vz * subDt;
  }

  const distSq = (target[0] - px) ** 2 + (target[1] - py) ** 2 + (target[2] - pz) ** 2;
  const speedSq = vx * vx + vy * vy + vz * vz;
  const settled = distSq < 0.000025 && speedSq < 0.0004;

  return {
    pos: [px, py, pz],
    vel: [vx, vy, vz],
    settled,
  };
}

/**
 * Advances one modular piece through:
 * assembled -> dragging -> falling (gravity + bounce) -> resting -> returning (magnetic spring) -> assembled.
 * When `options.autoReturn` is false, pieces remain resting loose on the studio floor until regrouped.
 */
export function stepPiecePhysics(
  state: PiecePhysicsState,
  pieceId: SculpturePieceId,
  targetPos: Vec3Tuple,
  targetRot: Vec3Tuple,
  floorY: number,
  dt: number,
  options: StepPiecePhysicsOptions = {},
): PiecePhysicsState {
  const safeDt = clampNumber(dt, 0, MAX_SIMULATION_DT);
  const cfg = PIECE_CONFIG[pieceId];
  const autoReturn = options.autoReturn ?? true;

  if (state.phase === 'dragging') {
    return state;
  }

  if (state.phase === 'assembled') {
    const alpha = 1 - Math.exp(-safeDt * 10);
    return {
      phase: 'assembled',
      position: [
        state.position[0] + (targetPos[0] - state.position[0]) * alpha,
        state.position[1] + (targetPos[1] - state.position[1]) * alpha,
        state.position[2] + (targetPos[2] - state.position[2]) * alpha,
      ],
      velocity: [0, 0, 0],
      rotation: [
        state.rotation[0] + (targetRot[0] - state.rotation[0]) * alpha,
        state.rotation[1] + (targetRot[1] - state.rotation[1]) * alpha,
        state.rotation[2] + (targetRot[2] - state.rotation[2]) * alpha,
      ],
      angularVelocity: [0, 0, 0],
      restTimer: 0,
      fallTimer: 0,
    };
  }

  if (state.phase === 'falling') {
    let [px, py, pz] = state.position;
    let [vx, vy, vz] = state.velocity;
    let [rx, ry, rz] = state.rotation;
    let [avx, avy, avz] = state.angularVelocity;

    vy += DROP_GRAVITY * safeDt;
    px += vx * safeDt;
    py += vy * safeDt;
    pz += vz * safeDt;

    rx += avx * safeDt;
    ry += avy * safeDt;
    rz += avz * safeDt;

    // Gentle aerodynamic damping while tumbling
    const airDamp = Math.exp(-safeDt * 1.4);
    vx *= airDamp;
    vz *= airDamp;
    avx *= airDamp;
    avy *= airDamp;
    avz *= airDamp;

    const fallTimer = state.fallTimer + safeDt;
    let nextPhase: PiecePhase = 'falling';
    let restTimer = 0;

    if (options.minX !== undefined && px < options.minX) {
      px = options.minX;
      vx = Math.abs(vx) * 0.45;
    } else if (options.maxX !== undefined && px > options.maxX) {
      px = options.maxX;
      vx = -Math.abs(vx) * 0.45;
    }

    if (py <= floorY) {
      py = floorY;
      if (Math.abs(vy) < 0.45 || fallTimer >= MAX_FALL_DURATION_SECONDS) {
        vy = 0;
        vx *= 0.45;
        vz *= 0.45;
        avx *= 0.25;
        avy *= 0.25;
        avz *= 0.25;
        nextPhase = 'resting';
        restTimer = 0;
      } else {
        vy = Math.abs(vy) * FLOOR_RESTITUTION;
        vx *= FLOOR_FRICTION;
        vz *= FLOOR_FRICTION;
        avx *= 0.65;
        avy *= 0.65;
        avz *= 0.65;
      }
    } else if (fallTimer >= MAX_FALL_DURATION_SECONDS) {
      vy = 0;
      nextPhase = 'resting';
      restTimer = 0;
    }

    return {
      phase: nextPhase,
      position: [px, py, pz],
      velocity: [vx, vy, vz],
      rotation: [rx, ry, rz],
      angularVelocity: [avx, avy, avz],
      restTimer,
      fallTimer,
    };
  }

  if (state.phase === 'resting') {
    const restTimer = state.restTimer + safeDt;
    const floorDrag = Math.exp(-safeDt * 9);
    const vx = state.velocity[0] * floorDrag;
    const vz = state.velocity[2] * floorDrag;
    const px = state.position[0] + vx * safeDt;
    const pz = state.position[2] + vz * safeDt;

    // Settle tilt softly against the floor surface
    const tiltLerp = 1 - Math.exp(-safeDt * 7);
    const rx = state.rotation[0] + (0.14 - state.rotation[0]) * tiltLerp;
    const ry = state.rotation[1] * (1 - tiltLerp * 0.4);
    const rz = state.rotation[2] * (1 - tiltLerp * 0.4);

    if (autoReturn && restTimer >= REST_BEFORE_RETURN_SECONDS) {
      return {
        phase: 'returning',
        position: [px, state.position[1], pz],
        // Subtle upward magnetic lift kick as pull engages
        velocity: [vx, 1.35, vz],
        rotation: [rx, ry, rz],
        angularVelocity: [0, 0, 0],
        restTimer,
        fallTimer: 0,
      };
    }

    return {
      phase: 'resting',
      position: [px, floorY, pz],
      velocity: [vx, 0, vz],
      rotation: [rx, ry, rz],
      angularVelocity: [0, 0, 0],
      restTimer,
      fallTimer: 0,
    };
  }

  // phase === 'returning' (magnetic spring back to assembled/scroll target)
  const posStep = stepSpring3D(
    state.position,
    state.velocity,
    targetPos,
    cfg.spring.stiffness,
    cfg.spring.damping,
    safeDt,
  );
  const rotStep = stepSpring3D(
    state.rotation,
    state.angularVelocity,
    targetRot,
    cfg.spring.stiffness * 1.1,
    cfg.spring.damping * 1.05,
    safeDt,
  );

  if (posStep.settled && rotStep.settled) {
    return {
      phase: 'assembled',
      position: [targetPos[0], targetPos[1], targetPos[2]],
      velocity: [0, 0, 0],
      rotation: [targetRot[0], targetRot[1], targetRot[2]],
      angularVelocity: [0, 0, 0],
      restTimer: 0,
      fallTimer: 0,
    };
  }

  return {
    phase: 'returning',
    position: posStep.pos,
    velocity: posStep.vel,
    rotation: rotStep.pos,
    angularVelocity: rotStep.vel,
    restTimer: 0,
    fallTimer: 0,
  };
}

/**
 * Bounded 2.5D GPU layer offsets for MobileSpecimen (scroll parallax + tap explode + horizontal tilt + post-intro settle).
 */
export function computeMobileLayerTransforms(
  scrollProgress: number,
  tiltX: number,
  tiltY: number,
  isExpanded: boolean,
  settleProgress = 0,
): MobileSpecimenTransforms {
  const scroll = smoothstep01(clampNumber(scrollProgress, 0, 1));
  const expand = isExpanded ? 1 : 0;
  const settle = smoothstep01(clampNumber(settleProgress, 0, 1));
  const factor = clampNumber(expand * 0.92 + scroll * 0.62 + settle * 0.58, 0, 1.18);

  const safeTiltX = clampNumber(tiltX, -1, 1);
  const safeTiltY = clampNumber(tiltY, -1, 1);

  return {
    cardRotX: Number((safeTiltY * 6 - scroll * 3.5).toFixed(3)),
    cardRotY: Number((safeTiltX * 11).toFixed(3)),
    factor: Number(factor.toFixed(4)),
    ghostOpacity: Number(clampNumber(0.07 + factor * 0.64, 0.07, 0.78).toFixed(3)),
    shadow: {
      tx: Number((10 + 14 * factor - safeTiltX * 8).toFixed(2)),
      ty: Number((14 + 18 * factor + safeTiltY * 5).toFixed(2)),
      opacity: Number(clampNumber(0.22 - factor * 0.08, 0.1, 0.24).toFixed(3)),
      scale: Number((0.99 + factor * 0.045).toFixed(4)),
    },
    layers: {
      'letter-l': {
        tx: Number((-16 * factor - 5 * safeTiltX).toFixed(2)),
        ty: Number((-5 * factor).toFixed(2)),
        tz: Number((8 + 14 * factor).toFixed(2)),
        rotZ: Number((-3.2 * factor).toFixed(2)),
        scale: 1,
      },
      'letter-g': {
        tx: Number((13 * factor + 6 * safeTiltX).toFixed(2)),
        ty: Number((4 * factor).toFixed(2)),
        tz: Number((18 + 30 * factor).toFixed(2)),
        rotZ: Number((2.6 * factor).toFixed(2)),
        scale: Number((1 + 0.03 * factor).toFixed(4)),
      },
      'peel-flap': {
        tx: Number((22 * factor + 9 * safeTiltX).toFixed(2)),
        ty: Number((11 * factor).toFixed(2)),
        tz: Number((28 + 48 * factor).toFixed(2)),
        rotZ: Number((6.2 * factor).toFixed(2)),
        scale: Number((1 + 0.055 * factor).toFixed(4)),
      },
      'reg-target': {
        tx: Number((16 * factor + 8 * safeTiltX).toFixed(2)),
        ty: Number((-15 * factor).toFixed(2)),
        tz: Number((24 + 38 * factor).toFixed(2)),
        rotZ: Number((38 * factor + 62 * scroll).toFixed(2)),
        scale: Number((1 + 0.045 * factor).toFixed(4)),
      },
    },
  };
}
