import { describe, expect, it } from 'vitest';
import {
  buildPeelCurlGeometryData,
  LG_3D_CONTOURS,
  LG_CROSSHAIR_SPEC,
  LG_LOGO_VIEWBOX,
  LG_SVG_PATHS,
  pxToWorld,
} from '@/lib/lgLogoGeometry';

describe('lgLogoGeometry', () => {
  it('produces valid closed SVG paths without NaN', () => {
    expect(LG_LOGO_VIEWBOX).toBe('160 175 740 640');

    const paths = [
      LG_SVG_PATHS.lMonolith,
      LG_SVG_PATHS.gUpperArch,
      LG_SVG_PATHS.gLowerHook,
      LG_SVG_PATHS.peelFlap,
      LG_SVG_PATHS.peelShadow,
    ];

    for (const d of paths) {
      expect(d.length).toBeGreaterThan(20);
      expect(d.startsWith('M ')).toBe(true);
      expect(d.endsWith(' Z')).toBe(true);
      expect(d).not.toContain('NaN');
    }
  });

  it('produces bounded, finite 3D contours and centroids', () => {
    const contours = [
      LG_3D_CONTOURS.lMonolith.points,
      LG_3D_CONTOURS.gGroup.upperPoints,
      LG_3D_CONTOURS.gGroup.lowerPoints,
    ];

    for (const contour of contours) {
      expect(contour.length).toBeGreaterThanOrEqual(6);
      for (const [x, y] of contour) {
        expect(Number.isFinite(x)).toBe(true);
        expect(Number.isFinite(y)).toBe(true);
        expect(Math.abs(x)).toBeLessThanOrEqual(1.6);
        expect(Math.abs(y)).toBeLessThanOrEqual(1.6);
      }
    }

    const [lx, ly] = LG_3D_CONTOURS.lMonolith.centroid;
    const [gx, gy] = LG_3D_CONTOURS.gGroup.centroid;
    expect(lx).toBeLessThan(gx);
    expect(Number.isFinite(ly)).toBe(true);
    expect(Number.isFinite(gy)).toBe(true);
    expect(LG_CROSSHAIR_SPEC.worldPos[0]).toBeGreaterThan(gx);
    expect(LG_CROSSHAIR_SPEC.worldPos[1]).toBeGreaterThan(gy);
  });

  it('maps reference center to world origin cleanly', () => {
    expect(pxToWorld(524, 496)).toEqual([0, 0]);
  });

  it('builds valid double-sided peel curl mesh data with in-bounds indices', () => {
    const data = buildPeelCurlGeometryData(16, 10);
    const vertexCount = data.positions.length / 3;

    expect(vertexCount).toBeGreaterThan(50);
    expect(data.normals.length).toBe(data.positions.length);
    expect(data.indices.length).toBeGreaterThan(100);
    expect(data.indices.length % 3).toBe(0);

    for (let i = 0; i < data.positions.length; i += 1) {
      expect(Number.isFinite(data.positions[i])).toBe(true);
      expect(Number.isFinite(data.normals[i])).toBe(true);
    }

    for (let i = 0; i < data.indices.length; i += 1) {
      const idx = data.indices[i] ?? -1;
      expect(idx).toBeGreaterThanOrEqual(0);
      expect(idx).toBeLessThan(vertexCount);
    }
  });
});
