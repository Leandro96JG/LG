export type Point2D = readonly [number, number];

export interface CrosshairSpec {
  readonly cx: number;
  readonly cy: number;
  readonly rOuter: number;
  readonly rDot: number;
  readonly arm: number;
  readonly worldPos: Point2D;
}

export interface ContourPiece3D {
  readonly points: readonly Point2D[];
  readonly centroid: Point2D;
}

export interface PeelCurlGeometryData {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint16Array;
  readonly centroid: readonly [number, number, number];
}

/** Reference pixel space derived from public/brand/lg-logo-mark.jpg (1024x1024). */
export const LG_REF_CENTER_X = 524;
export const LG_REF_CENTER_Y = 496;
export const LG_WORLD_SCALE = 1 / 260;

export const LG_LOGO_VIEWBOX = '160 175 740 640';

const G_CX = 576;
const G_CY = 506;
const G_R_OUT = 268;
const G_R_IN = 152;

/** Convert 1024x1024 logo reference coordinates into centered world XY (+Y up). */
export function pxToWorld(px: number, py: number): Point2D {
  return [
    Number(((px - LG_REF_CENTER_X) * LG_WORLD_SCALE).toFixed(5)),
    Number(((LG_REF_CENTER_Y - py) * LG_WORLD_SCALE).toFixed(5)),
  ];
}

function sampleCircleArcPx(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  segments: number,
): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const angle = startAngle + (endAngle - startAngle) * t;
    pts.push([
      Number((cx + Math.cos(angle) * radius).toFixed(3)),
      Number((cy + Math.sin(angle) * radius).toFixed(3)),
    ]);
  }
  return pts;
}

function sampleQuadraticPx(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  segments: number,
): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const inv = 1 - t;
    const x = inv * inv * p0[0] + 2 * inv * t * p1[0] + t * t * p2[0];
    const y = inv * inv * p0[1] + 2 * inv * t * p1[1] + t * t * p2[1];
    pts.push([Number(x.toFixed(3)), Number(y.toFixed(3))]);
  }
  return pts;
}

function intersectLineWithCirclePx(
  p0: Point2D,
  dir: Point2D,
  cx: number,
  cy: number,
  radius: number,
  preferLargestT: boolean,
): Point2D {
  const fx = p0[0] - cx;
  const fy = p0[1] - cy;
  const a = dir[0] * dir[0] + dir[1] * dir[1];
  const b = 2 * (fx * dir[0] + fy * dir[1]);
  const c = fx * fx + fy * fy - radius * radius;
  const disc = Math.max(0, b * b - 4 * a * c);
  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / (2 * a);
  const t2 = (-b + sqrtDisc) / (2 * a);
  const t = preferLargestT ? Math.max(t1, t2) : Math.min(t1, t2);
  return [
    Number((p0[0] + dir[0] * t).toFixed(3)),
    Number((p0[1] + dir[1] * t).toFixed(3)),
  ];
}

function dedupeSequentialPoints(points: readonly Point2D[], eps = 0.0005): Point2D[] {
  const result: Point2D[] = [];
  for (const pt of points) {
    const prev = result[result.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > eps) {
      result.push(pt);
    }
  }
  if (result.length > 1) {
    const first = result[0];
    const last = result[result.length - 1];
    if (first && last && Math.hypot(first[0] - last[0], first[1] - last[1]) <= eps) {
      result.pop();
    }
  }
  return result;
}

function signedArea2D(points: readonly Point2D[]): number {
  let area = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (!a || !b) continue;
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area * 0.5;
}

function ensureCounterClockwise(points: readonly Point2D[]): Point2D[] {
  const clean = dedupeSequentialPoints(points);
  if (signedArea2D(clean) < 0) {
    return [...clean].reverse();
  }
  return clean;
}

function computeCentroid(points: readonly Point2D[]): Point2D {
  if (points.length === 0) return [0, 0];
  let sumX = 0;
  let sumY = 0;
  for (const pt of points) {
    sumX += pt[0];
    sumY += pt[1];
  }
  return [
    Number((sumX / points.length).toFixed(5)),
    Number((sumY / points.length).toFixed(5)),
  ];
}

function pointsToSvgPath(points: readonly Point2D[]): string {
  if (points.length === 0) return '';
  const segments = points.map((pt, idx) =>
    `${idx === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`,
  );
  return `${segments.join(' ')} Z`;
}

// ---------------------------------------------------------------------------
// 1. Letter L Monolith
// ---------------------------------------------------------------------------
const L_MONOLITH_PX: readonly Point2D[] = [
  [206, 218],
  [324, 218],
  [324, 636],
  [568, 636],
  [476, 756],
  [206, 756],
];

// ---------------------------------------------------------------------------
// 2. Letter G — Upper Arch (clipped cleanly next to L stem & horizontal slot)
// ---------------------------------------------------------------------------
const gUpperOuterLeftX = 342;
const gUpperOuterLeftY = G_CY - Math.sqrt(G_R_OUT * G_R_OUT - (gUpperOuterLeftX - G_CX) ** 2);
const gUpperOuterRightY = 416;
const gUpperOuterRightX = G_CX + Math.sqrt(G_R_OUT * G_R_OUT - (gUpperOuterRightY - G_CY) ** 2);
const gUpperInnerRightX = G_CX + Math.sqrt(G_R_IN * G_R_IN - (gUpperOuterRightY - G_CY) ** 2);
const gUpperInnerBotY = 618;
const gUpperInnerBotX = G_CX - Math.sqrt(G_R_IN * G_R_IN - (gUpperInnerBotY - G_CY) ** 2);

// Note: atan2 in SVG pixel coordinates (+Y down)
// Left clip (342, ~375) is in upper-left (-2.63 rad); top is -PI/2; right slot (828, 416) is -0.34 rad.
const gUpperOuterStartAngle = Math.atan2(gUpperOuterLeftY - G_CY, gUpperOuterLeftX - G_CX);
const gUpperOuterEndAngle = Math.atan2(gUpperOuterRightY - G_CY, gUpperOuterRightX - G_CX);

// Inner arch runs clockwise in SVG? From (698, 416) [-0.63 rad] back over top (-PI/2) through left (-PI) down to (473, 618) [+2.31 rad]
// In negative-angle direction: startAngle = -0.634, endAngle = 2.31 - 2*PI = -3.97
const gUpperInnerStartAngle = Math.atan2(gUpperOuterRightY - G_CY, gUpperInnerRightX - G_CX);
const gUpperInnerEndAngleRaw = Math.atan2(gUpperInnerBotY - G_CY, gUpperInnerBotX - G_CX);
const gUpperInnerEndAngle = gUpperInnerEndAngleRaw - Math.PI * 2;

const G_UPPER_PX: readonly Point2D[] = dedupeSequentialPoints([
  ...sampleCircleArcPx(G_CX, G_CY, G_R_OUT, gUpperOuterStartAngle, gUpperOuterEndAngle, 34),
  ...sampleCircleArcPx(G_CX, G_CY, G_R_IN, gUpperInnerStartAngle, gUpperInnerEndAngle, 28),
  [342, gUpperInnerBotY],
]);

// ---------------------------------------------------------------------------
// 3. Letter G — Lower Crossbar + Bottom Hook (with peel cutout & parallel slash)
// ---------------------------------------------------------------------------
const gLowerTopY = 464;
const gLowerOuterTopRightX = G_CX + Math.sqrt(G_R_OUT * G_R_OUT - (gLowerTopY - G_CY) ** 2);
const gLowerBarBotY = 572;
const gLowerInnerRightX = G_CX + Math.sqrt(G_R_IN * G_R_IN - (gLowerBarBotY - G_CY) ** 2);

const PEEL_START_PX: Point2D = [
  Number((G_CX + Math.sqrt(G_R_OUT * G_R_OUT - (584 - G_CY) ** 2)).toFixed(3)),
  584,
];
const PEEL_CTRL_PX: Point2D = [700, 642];
const PEEL_END_PX: Point2D = [
  626,
  Number((G_CY + Math.sqrt(G_R_OUT * G_R_OUT - (626 - G_CX) ** 2)).toFixed(3)),
];

// Parallel diagonal slash separated by ~19px from L's [568, 636] -> [476, 756]
const SLASH_DIR: Point2D = [-92, 120];
const SLASH_LEN = Math.hypot(SLASH_DIR[0], SLASH_DIR[1]);
const SLASH_OFFSET = 19;
const SLASH_LINE_ORIGIN: Point2D = [
  568 + (SLASH_DIR[1] / SLASH_LEN) * SLASH_OFFSET,
  636 - (SLASH_DIR[0] / SLASH_LEN) * SLASH_OFFSET,
];
const gLowerDiagOuterPx = intersectLineWithCirclePx(
  SLASH_LINE_ORIGIN,
  SLASH_DIR,
  G_CX,
  G_CY,
  G_R_OUT,
  true,
);
const gLowerDiagInnerPx = intersectLineWithCirclePx(
  SLASH_LINE_ORIGIN,
  SLASH_DIR,
  G_CX,
  G_CY,
  G_R_IN,
  true,
);

const gLowerOuterTopAngle = Math.atan2(gLowerTopY - G_CY, gLowerOuterTopRightX - G_CX);
const gLowerPeelStartAngle = Math.atan2(PEEL_START_PX[1] - G_CY, PEEL_START_PX[0] - G_CX);
const gLowerPeelEndAngle = Math.atan2(PEEL_END_PX[1] - G_CY, PEEL_END_PX[0] - G_CX);
const gLowerDiagOuterAngle = Math.atan2(gLowerDiagOuterPx[1] - G_CY, gLowerDiagOuterPx[0] - G_CX);
const gLowerDiagInnerAngle = Math.atan2(gLowerDiagInnerPx[1] - G_CY, gLowerDiagInnerPx[0] - G_CX);
const gLowerInnerRightAngle = Math.atan2(gLowerBarBotY - G_CY, gLowerInnerRightX - G_CX);

const G_LOWER_PX: readonly Point2D[] = dedupeSequentialPoints([
  [550, gLowerTopY],
  ...sampleCircleArcPx(G_CX, G_CY, G_R_OUT, gLowerOuterTopAngle, gLowerPeelStartAngle, 12),
  ...sampleQuadraticPx(PEEL_START_PX, PEEL_CTRL_PX, PEEL_END_PX, 16),
  ...sampleCircleArcPx(G_CX, G_CY, G_R_OUT, gLowerPeelEndAngle, gLowerDiagOuterAngle, 12),
  gLowerDiagOuterPx,
  gLowerDiagInnerPx,
  ...sampleCircleArcPx(G_CX, G_CY, G_R_IN, gLowerDiagInnerAngle, gLowerInnerRightAngle, 14),
  [550, gLowerBarBotY],
]);

// ---------------------------------------------------------------------------
// 4. Peel Flap SVG Silhouette (2D/2.5D curled corner)
// ---------------------------------------------------------------------------
const PEEL_FLAP_PX: readonly Point2D[] = dedupeSequentialPoints([
  ...sampleQuadraticPx(PEEL_START_PX, PEEL_CTRL_PX, PEEL_END_PX, 18),
  ...sampleQuadraticPx(PEEL_END_PX, [748, 704], PEEL_START_PX, 16),
]);

const PEEL_SHADOW_PX: readonly Point2D[] = dedupeSequentialPoints([
  ...sampleQuadraticPx(PEEL_START_PX, PEEL_CTRL_PX, PEEL_END_PX, 14),
  ...sampleQuadraticPx(PEEL_END_PX, [706, 668], PEEL_START_PX, 14),
]);

export const LG_SVG_PATHS = {
  lMonolith: pointsToSvgPath(L_MONOLITH_PX),
  gUpperArch: pointsToSvgPath(G_UPPER_PX),
  gLowerHook: pointsToSvgPath(G_LOWER_PX),
  peelFlap: pointsToSvgPath(PEEL_FLAP_PX),
  peelShadow: pointsToSvgPath(PEEL_SHADOW_PX),
} as const;

// ---------------------------------------------------------------------------
// 5. World-Space 3D Contours (centered per piece around centroid)
// ---------------------------------------------------------------------------
function makeContourPiece(pxPoints: readonly Point2D[]): ContourPiece3D {
  const worldPts = ensureCounterClockwise(pxPoints.map((pt) => pxToWorld(pt[0], pt[1])));
  const centroid = computeCentroid(worldPts);
  const localPts: Point2D[] = worldPts.map(([x, y]) => [
    Number((x - centroid[0]).toFixed(5)),
    Number((y - centroid[1]).toFixed(5)),
  ]);
  return {
    points: localPts,
    centroid,
  };
}

const lPiece = makeContourPiece(L_MONOLITH_PX);
const gUpperWorld = ensureCounterClockwise(G_UPPER_PX.map((pt) => pxToWorld(pt[0], pt[1])));
const gLowerWorld = ensureCounterClockwise(G_LOWER_PX.map((pt) => pxToWorld(pt[0], pt[1])));
const gCombinedCentroid = computeCentroid([...gUpperWorld, ...gLowerWorld]);

const gUpperLocal: readonly Point2D[] = gUpperWorld.map(([x, y]) => [
  Number((x - gCombinedCentroid[0]).toFixed(5)),
  Number((y - gCombinedCentroid[1]).toFixed(5)),
]);
const gLowerLocal: readonly Point2D[] = gLowerWorld.map(([x, y]) => [
  Number((x - gCombinedCentroid[0]).toFixed(5)),
  Number((y - gCombinedCentroid[1]).toFixed(5)),
]);

export const LG_3D_CONTOURS = {
  lMonolith: lPiece,
  gGroup: {
    centroid: gCombinedCentroid,
    upperPoints: gUpperLocal,
    lowerPoints: gLowerLocal,
  },
} as const;

export const LG_CROSSHAIR_SPEC: CrosshairSpec = {
  cx: 808,
  cy: 254,
  rOuter: 38,
  rDot: 16,
  arm: 62,
  worldPos: pxToWorld(808, 254),
};

// ---------------------------------------------------------------------------
// 6. Parametric Solidified 3D Peel Curl Mesh
// ---------------------------------------------------------------------------
function evalQuadratic2D(p0: Point2D, p1: Point2D, p2: Point2D, t: number): Point2D {
  const inv = 1 - t;
  return [
    inv * inv * p0[0] + 2 * inv * t * p1[0] + t * t * p2[0],
    inv * inv * p0[1] + 2 * inv * t * p1[1] + t * t * p2[1],
  ];
}

/**
 * Generates a thin double-sided solid curled vinyl sheet for the peeled bottom-right G corner,
 * centered around its own local centroid so rotation/fall physics pivot naturally.
 */
export function buildPeelCurlGeometryData(segU = 20, segV = 12): PeelCurlGeometryData {
  const uCount = Math.max(4, segU);
  const vCount = Math.max(3, segV);
  const cols = uCount + 1;
  const rows = vCount + 1;

  const pStart = pxToWorld(PEEL_START_PX[0], PEEL_START_PX[1]);
  const pCtrl = pxToWorld(PEEL_CTRL_PX[0], PEEL_CTRL_PX[1]);
  const pEnd = pxToWorld(PEEL_END_PX[0], PEEL_END_PX[1]);
  const outerApex = pxToWorld(762, 694);

  const frontZBase = 0.222;
  const halfThick = 0.014;

  const baseVerts: Array<[number, number, number]> = [];
  for (let iv = 0; iv <= vCount; iv += 1) {
    const v = iv / vCount;
    for (let iu = 0; iu <= uCount; iu += 1) {
      const u = iu / uCount;
      const creasePt = evalQuadratic2D(pStart, pCtrl, pEnd, u);
      const outerPt = evalQuadratic2D(pStart, outerApex, pEnd, u);
      const arch = Math.sin(u * Math.PI);
      const curlXY = v * (0.14 + 0.86 * arch);
      const x = creasePt[0] + (outerPt[0] - creasePt[0]) * curlXY;
      const y = creasePt[1] + (outerPt[1] - creasePt[1]) * curlXY;
      // Smoothly lift away from the G face as v approaches the curled lip
      const z = frontZBase + Math.pow(v, 1.35) * (0.04 + 0.21 * arch);
      baseVerts.push([x, y, z]);
    }
  }

  let sumX = 0;
  let sumY = 0;
  let sumZ = 0;
  for (const v of baseVerts) {
    sumX += v[0];
    sumY += v[1];
    sumZ += v[2];
  }
  const centroid: [number, number, number] = [
    Number((sumX / baseVerts.length).toFixed(5)),
    Number((sumY / baseVerts.length).toFixed(5)),
    Number((sumZ / baseVerts.length).toFixed(5)),
  ];

  const centeredVerts = baseVerts.map<[number, number, number]>(([x, y, z]) => [
    x - centroid[0],
    y - centroid[1],
    z - centroid[2],
  ]);

  // Compute grid normals via central finite differences
  const gridNormals: Array<[number, number, number]> = [];
  for (let iv = 0; iv <= vCount; iv += 1) {
    for (let iu = 0; iu <= uCount; iu += 1) {
      const iu0 = Math.max(0, iu - 1);
      const iu1 = Math.min(uCount, iu + 1);
      const iv0 = Math.max(0, iv - 1);
      const iv1 = Math.min(vCount, iv + 1);

      const pu0 = centeredVerts[iv * cols + iu0] ?? [0, 0, 0];
      const pu1 = centeredVerts[iv * cols + iu1] ?? [0, 0, 0];
      const pv0 = centeredVerts[iv0 * cols + iu] ?? [0, 0, 0];
      const pv1 = centeredVerts[iv1 * cols + iu] ?? [0, 0, 0];

      const du: [number, number, number] = [pu1[0] - pu0[0], pu1[1] - pu0[1], pu1[2] - pu0[2]];
      const dv: [number, number, number] = [pv1[0] - pv0[0], pv1[1] - pv0[1], pv1[2] - pv0[2]];

      // Cross product oriented toward +Z
      let nx = du[1] * dv[2] - du[2] * dv[1];
      let ny = du[2] * dv[0] - du[0] * dv[2];
      let nz = du[0] * dv[1] - du[1] * dv[0];
      if (nz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const len = Math.hypot(nx, ny, nz) || 1;
      gridNormals.push([nx / len, ny / len, nz / len]);
    }
  }

  // Front layer (0..count-1) + Back layer (count..2*count-1)
  const layerSize = centeredVerts.length;
  const totalVerts = layerSize * 2;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);

  for (let i = 0; i < layerSize; i += 1) {
    const p = centeredVerts[i] ?? [0, 0, 0];
    const n = gridNormals[i] ?? [0, 0, 1];

    const fIdx = i * 3;
    positions[fIdx] = p[0] + n[0] * halfThick;
    positions[fIdx + 1] = p[1] + n[1] * halfThick;
    positions[fIdx + 2] = p[2] + n[2] * halfThick;
    normals[fIdx] = n[0];
    normals[fIdx + 1] = n[1];
    normals[fIdx + 2] = n[2];

    const bIdx = (layerSize + i) * 3;
    positions[bIdx] = p[0] - n[0] * halfThick;
    positions[bIdx + 1] = p[1] - n[1] * halfThick;
    positions[bIdx + 2] = p[2] - n[2] * halfThick;
    normals[bIdx] = -n[0];
    normals[bIdx + 1] = -n[1];
    normals[bIdx + 2] = -n[2];
  }

  const indexList: number[] = [];
  for (let iv = 0; iv < vCount; iv += 1) {
    for (let iu = 0; iu < uCount; iu += 1) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;

      // Front face (ensure CCW around +normal)
      indexList.push(a, c, b, b, c, d);
      // Back face (reversed winding)
      const ba = layerSize + a;
      const bb = layerSize + b;
      const bc = layerSize + c;
      const bd = layerSize + d;
      indexList.push(ba, bb, bc, bb, bd, bc);
    }
  }

  // Stitch outer perimeter edge (v = vCount) so the curled lip has visible thickness
  const topRowOffset = vCount * cols;
  for (let iu = 0; iu < uCount; iu += 1) {
    const f0 = topRowOffset + iu;
    const f1 = f0 + 1;
    const b0 = layerSize + f0;
    const b1 = layerSize + f1;
    indexList.push(f0, b0, f1, f1, b0, b1);
  }

  return {
    positions,
    normals,
    indices: new Uint16Array(indexList),
    centroid,
  };
}
