'use client';

import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Canvas, type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSmoothScroll } from '@/components/chrome/SmoothScrollProvider';
import {
  clampDragBounds,
  clampNumber,
  computeScrollPose,
  createInitialPiecePhysicsState,
  PIECE_CONFIG,
  type PiecePhysicsState,
  type SculpturePieceId,
  smoothstep01,
  stepPiecePhysics,
} from '@/lib/heroSculptureMath';
import {
  buildPeelCurlGeometryData,
  LG_3D_CONTOURS,
  LG_CROSSHAIR_SPEC,
  type Point2D,
} from '@/lib/lgLogoGeometry';

export interface HeroLogo3DCanvasProps {
  inView: boolean;
  exploded: boolean;
  autoReturn: boolean;
  resetSignal: number;
  sectionRef?: RefObject<HTMLElement | null>;
  onCursorChange?: (cursor: 'default' | 'drag' | 'grabbing') => void;
  onActivePieceChange?: (piece: SculpturePieceId | null) => void;
  onReady?: () => void;
}

type DragSession =
  | {
      kind: 'piece';
      pieceId: SculpturePieceId;
      plane: THREE.Plane;
      grabOffset: THREE.Vector3;
      lastLocalX: number;
      lastLocalY: number;
      lastTimeMs: number;
      velX: number;
      velY: number;
    }
  | {
      kind: 'orbit';
      startClientX: number;
      startClientY: number;
      startRotX: number;
      startRotY: number;
    };

const STUDIO_FLOOR_Y = -1.84;
const PIECE_IDS: readonly SculpturePieceId[] = [
  'letter-l',
  'letter-g',
  'peel-flap',
  'reg-target',
];

function buildExtrudedShapeGeometry(
  points: readonly Point2D[],
  depth = 0.36,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const first = points[0];
  if (first) {
    shape.moveTo(first[0], first[1]);
    for (let i = 1; i < points.length; i += 1) {
      const pt = points[i];
      if (pt) {
        shape.lineTo(pt[0], pt[1]);
      }
    }
    shape.closePath();
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.024,
    bevelSegments: 5,
    curveSegments: 24,
  });
  geom.translate(0, 0, -depth * 0.5);
  geom.computeVertexNormals();
  return geom;
}

function buildPeelBufferGeometry(): {
  geometry: THREE.BufferGeometry;
  centroid: readonly [number, number, number];
} {
  const data = buildPeelCurlGeometryData(22, 12);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
  geom.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geom.computeBoundingSphere();
  return { geometry: geom, centroid: data.centroid };
}

interface SculptureRigProps {
  exploded: boolean;
  autoReturn: boolean;
  resetSignal: number;
  sectionRef?: RefObject<HTMLElement | null>;
  onCursorChange?: (cursor: 'default' | 'drag' | 'grabbing') => void;
  onActivePieceChange?: (piece: SculpturePieceId | null) => void;
}

function SculptureRig({
  exploded,
  autoReturn,
  resetSignal,
  sectionRef,
  onCursorChange,
  onActivePieceChange,
}: SculptureRigProps) {
  const { camera, gl, viewport } = useThree();
  const { lenisVelocityRef } = useSmoothScroll();

  const rigGroupRef = useRef<THREE.Group>(null);
  const letterLRef = useRef<THREE.Group>(null);
  const letterGRef = useRef<THREE.Group>(null);
  const gUpperMeshRef = useRef<THREE.Mesh>(null);
  const gLowerMeshRef = useRef<THREE.Mesh>(null);
  const peelRef = useRef<THREE.Group>(null);
  const targetRef = useRef<THREE.Group>(null);
  const targetSpinnerRef = useRef<THREE.Group>(null);
  const backdropRef = useRef<THREE.Group>(null);

  const hoveredPieceRef = useRef<SculpturePieceId | null>(null);
  const dragSessionRef = useRef<DragSession | null>(null);
  const orbitTargetRef = useRef<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const pointerNdcRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const scrollProgressRef = useRef<number>(0);
  const explodeValueRef = useRef<number>(0);
  const autoReturnRef = useRef<boolean>(autoReturn);

  const homeX = clampNumber(viewport.width * 0.235, 1.25, 2.35);
  const homeY = 0.06;
  const boundsRef = useRef({
    homeX,
    homeY,
    dragMinX: -viewport.width * 0.46 - homeX,
    dragMaxX: viewport.width * 0.46 - homeX,
    dragMinY: STUDIO_FLOOR_Y - homeY,
    dragMaxY: viewport.height * 0.42 - homeY,
  });
  boundsRef.current = {
    homeX,
    homeY,
    dragMinX: -viewport.width * 0.46 - homeX,
    dragMaxX: viewport.width * 0.46 - homeX,
    dragMinY: STUDIO_FLOOR_Y - homeY,
    dragMaxY: viewport.height * 0.42 - homeY,
  };

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndcVec = useMemo(() => new THREE.Vector2(), []);
  const hitVec = useMemo(() => new THREE.Vector3(), []);
  const camDirVec = useMemo(() => new THREE.Vector3(), []);
  const worldVec = useMemo(() => new THREE.Vector3(), []);

  // Build sculpted geometries & physical studio materials once
  const assets = useMemo(() => {
    const lGeom = buildExtrudedShapeGeometry(LG_3D_CONTOURS.lMonolith.points, 0.36);
    const gUpperGeom = buildExtrudedShapeGeometry(LG_3D_CONTOURS.gGroup.upperPoints, 0.36);
    const gLowerGeom = buildExtrudedShapeGeometry(LG_3D_CONTOURS.gGroup.lowerPoints, 0.36);
    const peelBuild = buildPeelBufferGeometry();

    const targetRingGeom = new THREE.TorusGeometry(0.145, 0.013, 14, 48);
    const targetDotGeom = new THREE.SphereGeometry(0.056, 24, 24);
    const targetArmGeom = new THREE.CylinderGeometry(0.008, 0.008, 0.44, 12);
    const calRingGeom = new THREE.TorusGeometry(1.96, 0.007, 12, 96);
    const cmykCubeGeom = new THREE.BoxGeometry(0.085, 0.085, 0.085);
    const catchPlaneGeom = new THREE.PlaneGeometry(24, 14);

    const lMat = new THREE.MeshPhysicalMaterial({
      color: '#2A3340',
      emissive: '#1B222B',
      emissiveIntensity: 0.14,
      roughness: 0.34,
      metalness: 0.16,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
    });

    const gMat = new THREE.MeshPhysicalMaterial({
      color: '#FA5A00',
      emissive: '#D94900',
      emissiveIntensity: 0.08,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    });

    const peelMat = new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      emissive: '#F2F5F8',
      emissiveIntensity: 0.34,
      roughness: 0.32,
      metalness: 0.0,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
    });

    const targetDarkMat = new THREE.MeshPhysicalMaterial({
      color: '#1E252E',
      roughness: 0.28,
      metalness: 0.25,
      clearcoat: 0.5,
    });

    const targetOrangeMat = new THREE.MeshPhysicalMaterial({
      color: '#FA5A00',
      roughness: 0.2,
      metalness: 0.1,
      clearcoat: 0.85,
    });

    const calRingMat = new THREE.MeshBasicMaterial({
      color: '#8C95A2',
      transparent: true,
      opacity: 0.36,
    });

    const cmykMats = ['#00AEEF', '#EC008C', '#FFF200', '#1E252E'].map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: hex,
          roughness: 0.26,
          metalness: 0.05,
          clearcoat: 0.55,
        }),
    );

    const catchMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    return {
      lGeom,
      gUpperGeom,
      gLowerGeom,
      peelGeom: peelBuild.geometry,
      peelCentroid: peelBuild.centroid,
      targetRingGeom,
      targetDotGeom,
      targetArmGeom,
      calRingGeom,
      cmykCubeGeom,
      catchPlaneGeom,
      lMat,
      gMat,
      peelMat,
      targetDarkMat,
      targetOrangeMat,
      calRingMat,
      cmykMats,
      catchMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.lGeom.dispose();
      assets.gUpperGeom.dispose();
      assets.gLowerGeom.dispose();
      assets.peelGeom.dispose();
      assets.targetRingGeom.dispose();
      assets.targetDotGeom.dispose();
      assets.targetArmGeom.dispose();
      assets.calRingGeom.dispose();
      assets.cmykCubeGeom.dispose();
      assets.catchPlaneGeom.dispose();
      assets.lMat.dispose();
      assets.gMat.dispose();
      assets.peelMat.dispose();
      assets.targetDarkMat.dispose();
      assets.targetOrangeMat.dispose();
      assets.calRingMat.dispose();
      assets.catchMat.dispose();
      for (const m of assets.cmykMats) {
        m.dispose();
      }
    };
  }, [assets]);

  const restPositions = useMemo<Record<SculpturePieceId, readonly [number, number, number]>>(
    () => ({
      'letter-l': [LG_3D_CONTOURS.lMonolith.centroid[0], LG_3D_CONTOURS.lMonolith.centroid[1], 0],
      'letter-g': [
        LG_3D_CONTOURS.gGroup.centroid[0],
        LG_3D_CONTOURS.gGroup.centroid[1],
        0,
      ],
      'peel-flap': assets.peelCentroid,
      'reg-target': [LG_CROSSHAIR_SPEC.worldPos[0], LG_CROSSHAIR_SPEC.worldPos[1], 0.08],
    }),
    [assets.peelCentroid],
  );

  const floorOffsets = useMemo<Record<SculpturePieceId, number>>(
    () => ({
      'letter-l': STUDIO_FLOOR_Y + 0.88 - restPositions['letter-l'][1],
      'letter-g': STUDIO_FLOOR_Y + 1.0 - restPositions['letter-g'][1],
      'peel-flap': STUDIO_FLOOR_Y + 0.28 - restPositions['peel-flap'][1],
      'reg-target': STUDIO_FLOOR_Y + 0.22 - restPositions['reg-target'][1],
    }),
    [restPositions],
  );

  const physicsRef = useRef<Record<SculpturePieceId, PiecePhysicsState>>({
    'letter-l': createInitialPiecePhysicsState([0, 0, 0]),
    'letter-g': createInitialPiecePhysicsState([0, 0, 0]),
    'peel-flap': createInitialPiecePhysicsState([0, 0, 0]),
    'reg-target': createInitialPiecePhysicsState([0, 0, 0]),
  });

  // Sync autoReturn ref and trigger immediate magnetic regroup when re-enabled or reset
  useEffect(() => {
    const wasManual = !autoReturnRef.current;
    autoReturnRef.current = autoReturn;
    if (!autoReturn || (!wasManual && resetSignal === 0)) return;
    const states = physicsRef.current;
    for (const id of PIECE_IDS) {
      const current = states[id];
      if (current.phase === 'falling' || current.phase === 'resting') {
        states[id] = {
          ...current,
          phase: 'returning',
          velocity: [current.velocity[0], 1.4, current.velocity[2]],
        };
      }
    }
  }, [autoReturn, resetSignal]);

  // Passive scroll progress & subtle ambient pointer tracking
  useEffect(() => {
    const updateScroll = () => {
      const sectionEl = sectionRef?.current;
      if (sectionEl) {
        const rect = sectionEl.getBoundingClientRect();
        const span = Math.max(window.innerHeight * 0.72, rect.height * 0.75);
        scrollProgressRef.current = clampNumber(-rect.top / span, 0, 1);
      } else {
        scrollProgressRef.current = clampNumber(window.scrollY / Math.max(1, window.innerHeight * 0.75), 0, 1);
      }
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdcRef.current.x = clampNumber(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -1.5,
        1.5,
      );
      pointerNdcRef.current.y = clampNumber(
        -(((e.clientY - rect.top) / rect.height) * 2 - 1),
        -1.5,
        1.5,
      );
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('pointermove', onWindowPointerMove);
    };
  }, [gl.domElement, sectionRef]);

  // Global drag tracking so fast pointer drags never drop outside the mesh
  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;

      if (session.kind === 'orbit') {
        const dx = (e.clientX - session.startClientX) / 220;
        const dy = (e.clientY - session.startClientY) / 220;
        orbitTargetRef.current.ry = clampNumber(session.startRotY + dx * 0.65, -0.52, 0.52);
        orbitTargetRef.current.rx = clampNumber(session.startRotX + dy * 0.42, -0.32, 0.32);
        return;
      }

      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndcVec.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1),
      );
      raycaster.setFromCamera(ndcVec, camera);

      if (!raycaster.ray.intersectPlane(session.plane, hitVec)) return;
      hitVec.add(session.grabOffset);

      if (rigGroupRef.current) {
        rigGroupRef.current.worldToLocal(hitVec);
      }

      const rest = restPositions[session.pieceId];
      const b = boundsRef.current;
      const clamped = clampDragBounds(
        hitVec.x - rest[0],
        hitVec.y - rest[1],
        b.dragMinX - rest[0],
        b.dragMaxX - rest[0],
        b.dragMinY - rest[1],
        b.dragMaxY - rest[1],
      );

      const now = performance.now();
      const dtSec = Math.max(0.008, (now - session.lastTimeMs) / 1000);
      const instVx = clampNumber((clamped.x - session.lastLocalX) / dtSec, -5.5, 5.5);
      const instVy = clampNumber((clamped.y - session.lastLocalY) / dtSec, -5.5, 5.5);

      session.velX = session.velX * 0.45 + instVx * 0.55;
      session.velY = session.velY * 0.45 + instVy * 0.55;
      session.lastLocalX = clamped.x;
      session.lastLocalY = clamped.y;
      session.lastTimeMs = now;

      const currentState = physicsRef.current[session.pieceId];
      physicsRef.current[session.pieceId] = {
        ...currentState,
        phase: 'dragging',
        position: [clamped.x, clamped.y, PIECE_CONFIG[session.pieceId].hoverLiftZ + 0.16],
        velocity: [session.velX, session.velY, 0],
        rotation: [
          clampNumber(-session.velY * 0.055, -0.28, 0.28),
          clampNumber(session.velX * 0.075, -0.35, 0.35),
          clampNumber(-session.velX * 0.04, -0.22, 0.22),
        ],
      };
    };

    const handleRelease = () => {
      const session = dragSessionRef.current;
      if (!session) return;
      dragSessionRef.current = null;
      onActivePieceChange?.(null);

      if (session.kind === 'orbit') {
        orbitTargetRef.current.rx = 0;
        orbitTargetRef.current.ry = 0;
        onCursorChange?.(hoveredPieceRef.current ? 'drag' : 'default');
        return;
      }

      const current = physicsRef.current[session.pieceId];
      physicsRef.current[session.pieceId] = {
        ...current,
        phase: 'falling',
        velocity: [
          clampNumber(session.velX * 0.42, -3.2, 3.2),
          clampNumber(session.velY * 0.3, -1.8, 2.2),
          0.14,
        ],
        angularVelocity: [
          clampNumber(-session.velY * 0.45 + 0.8, -3.2, 3.2),
          clampNumber(session.velX * 0.65, -3.8, 3.8),
          clampNumber(-session.velX * 0.42, -2.8, 2.8),
        ],
        fallTimer: 0,
        restTimer: 0,
      };
      onCursorChange?.(hoveredPieceRef.current ? 'drag' : 'default');
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleRelease);
    window.addEventListener('pointercancel', handleRelease);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleRelease);
      window.removeEventListener('pointercancel', handleRelease);
    };
  }, [
    camera,
    gl.domElement,
    hitVec,
    ndcVec,
    onActivePieceChange,
    onCursorChange,
    raycaster,
    restPositions,
  ]);

  const getGroupRef = (id: SculpturePieceId): THREE.Group | null => {
    switch (id) {
      case 'letter-l':
        return letterLRef.current;
      case 'letter-g':
        return letterGRef.current;
      case 'peel-flap':
        return peelRef.current;
      case 'reg-target':
        return targetRef.current;
    }
  };

  const beginPieceDrag = (id: SculpturePieceId, e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const pieceGroup = getGroupRef(id);
    if (!pieceGroup) return;

    pieceGroup.getWorldPosition(worldVec);
    camera.getWorldDirection(camDirVec).negate();
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDirVec.clone(), worldVec);

    const grabOffset = new THREE.Vector3();
    if (e.ray.intersectPlane(plane, hitVec)) {
      grabOffset.copy(worldVec).sub(hitVec);
    }

    const cur = physicsRef.current[id];
    dragSessionRef.current = {
      kind: 'piece',
      pieceId: id,
      plane,
      grabOffset,
      lastLocalX: cur.position[0],
      lastLocalY: cur.position[1],
      lastTimeMs: performance.now(),
      velX: 0,
      velY: 0,
    };

    physicsRef.current[id] = {
      ...cur,
      phase: 'dragging',
      velocity: [0, 0, 0],
      angularVelocity: [0, 0, 0],
    };

    onActivePieceChange?.(id);
    onCursorChange?.('grabbing');
  };

  const beginOrbitDrag = (e: ThreeEvent<PointerEvent>) => {
    if (dragSessionRef.current) return;
    dragSessionRef.current = {
      kind: 'orbit',
      startClientX: e.nativeEvent.clientX,
      startClientY: e.nativeEvent.clientY,
      startRotX: orbitTargetRef.current.rx,
      startRotY: orbitTargetRef.current.ry,
    };
    onCursorChange?.('grabbing');
  };

  const handlePieceHover = (id: SculpturePieceId, hovered: boolean, e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (hovered) {
      hoveredPieceRef.current = id;
      if (!dragSessionRef.current) {
        onCursorChange?.('drag');
        onActivePieceChange?.(id);
      }
    } else if (hoveredPieceRef.current === id) {
      hoveredPieceRef.current = null;
      if (!dragSessionRef.current) {
        onCursorChange?.('default');
        onActivePieceChange?.(null);
      }
    }
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-dt * 6.5);

    // Smooth manual explode toggle
    explodeValueRef.current += ((exploded ? 1 : 0) - explodeValueRef.current) * damp;
    const explodeFactor = smoothstep01(
      Math.max(scrollProgressRef.current, explodeValueRef.current),
    );

    // Rig gentle idle float + pointer parallax + orbit drag
    if (rigGroupRef.current) {
      const targetRigRotY =
        (dragSessionRef.current?.kind === 'orbit'
          ? orbitTargetRef.current.ry
          : pointerNdcRef.current.x * 0.14) -
        scrollProgressRef.current * 0.14;
      const targetRigRotX =
        (dragSessionRef.current?.kind === 'orbit'
          ? orbitTargetRef.current.rx
          : -pointerNdcRef.current.y * 0.09) +
        scrollProgressRef.current * 0.06;

      rigGroupRef.current.rotation.y += (targetRigRotY - rigGroupRef.current.rotation.y) * damp;
      rigGroupRef.current.rotation.x += (targetRigRotX - rigGroupRef.current.rotation.x) * damp;
      rigGroupRef.current.position.x = boundsRef.current.homeX;
      rigGroupRef.current.position.y = boundsRef.current.homeY + Math.sin(t * 1.15) * 0.032;
    }

    // Subtle mechanical split between G upper arch & lower hook during scroll/explode
    if (gUpperMeshRef.current && gLowerMeshRef.current) {
      const split = explodeFactor * 0.055;
      gUpperMeshRef.current.position.y += (split - gUpperMeshRef.current.position.y) * damp;
      gLowerMeshRef.current.position.y += (-split - gLowerMeshRef.current.position.y) * damp;
    }

    // Continuous precision spin on registration target + Lenis scroll velocity boost
    if (targetSpinnerRef.current) {
      const scrollSpin = clampNumber(Math.abs(lenisVelocityRef.current) * 0.06, 0, 2.2);
      targetSpinnerRef.current.rotation.z -= dt * (0.45 + scrollSpin);
    }

    // Subtle counter-parallax on backdrop calibration ring
    if (backdropRef.current) {
      backdropRef.current.rotation.z = t * 0.045 + explodeFactor * 0.25;
      backdropRef.current.position.z = -0.68 - explodeFactor * 0.24;
    }

    // Step modular piece physics and apply to Three.js groups
    for (const id of PIECE_IDS) {
      const pose = computeScrollPose(id, scrollProgressRef.current, explodeValueRef.current);
      const isHovered = hoveredPieceRef.current === id && !dragSessionRef.current;
      const hoverZ = isHovered ? PIECE_CONFIG[id].hoverLiftZ : 0;

      // Subtle breathing lift on the peel corner when assembled
      const peelIdleZ = id === 'peel-flap' ? Math.sin(t * 1.9) * 0.014 : 0;

      const targetPos: readonly [number, number, number] = [
        pose.position[0],
        pose.position[1],
        pose.position[2] + hoverZ + peelIdleZ,
      ];

      const rest = restPositions[id];
      const b = boundsRef.current;
      const nextState = stepPiecePhysics(
        physicsRef.current[id],
        id,
        targetPos,
        pose.rotation,
        floorOffsets[id],
        dt,
        {
          autoReturn: autoReturnRef.current,
          minX: b.dragMinX - rest[0],
          maxX: b.dragMaxX - rest[0],
        },
      );
      physicsRef.current[id] = nextState;

      const group = getGroupRef(id);
      if (group) {
        group.position.set(
          rest[0] + nextState.position[0],
          rest[1] + nextState.position[1],
          rest[2] + nextState.position[2],
        );
        group.rotation.set(
          nextState.rotation[0],
          nextState.rotation[1],
          nextState.rotation[2],
        );

        const targetScale =
          nextState.phase === 'dragging' ? 1.045 : isHovered ? 1.03 : 1;
        const nextScale = group.scale.x + (targetScale - group.scale.x) * damp;
        group.scale.setScalar(nextScale);
      }
    }
  });

  return (
    <>
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#FFFDF9"
          position={[4, 4, 4]}
          rotation={[0, -0.6, 0]}
          scale={[6, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#DCE5F0"
          position={[-5, 1, 2]}
          rotation={[0, 1.1, 0]}
          scale={[5, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#FFFFFF"
          position={[0, 6, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[6, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#FA5A00"
          position={[2.5, -3.5, 2.5]}
          rotation={[-0.6, -0.4, 0]}
          scale={[4, 2.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.55}
          color="#FFFFFF"
          position={[0.8, -1.2, 5.5]}
          rotation={[-0.2, 0, 0]}
          scale={[6, 4, 1]}
        />
      </Environment>

      <hemisphereLight args={['#FFFDF9', '#E2E7EE', 0.72]} />
      <directionalLight position={[4.2, 5.5, 5.2]} intensity={1.15} color="#FFFDF9" />
      <directionalLight position={[-4.5, -1.5, 3.8]} intensity={0.62} color="#DCE4EF" />

      {/* Invisible background orbit catch plane */}
      <mesh
        position={[0, 0, -1.1]}
        geometry={assets.catchPlaneGeom}
        material={assets.catchMat}
        onPointerDown={beginOrbitDrag}
      />

      <group ref={rigGroupRef} position={[homeX, homeY, 0]}>
        {/* Backdrop calibration ring & CMYK proof cubes */}
        <group ref={backdropRef} position={[0, 0, -0.68]}>
          <mesh geometry={assets.calRingGeom} material={assets.calRingMat} />
          {assets.cmykMats.map((mat, idx) => (
            <mesh
              key={idx}
              position={[-1.65 + idx * 0.145, -1.42, 0.04]}
              rotation={[0.28, 0.42 + idx * 0.2, 0.12]}
              geometry={assets.cmykCubeGeom}
              material={mat}
            />
          ))}
        </group>

        {/* Piece 1: Letter L Monolith */}
        <group
          ref={letterLRef}
          position={restPositions['letter-l']}
          onPointerOver={(e) => handlePieceHover('letter-l', true, e)}
          onPointerOut={(e) => handlePieceHover('letter-l', false, e)}
          onPointerDown={(e) => beginPieceDrag('letter-l', e)}
        >
          <mesh geometry={assets.lGeom} material={assets.lMat} />
        </group>

        {/* Piece 2: Letter G (Upper Arch + Lower Hook) */}
        <group
          ref={letterGRef}
          position={restPositions['letter-g']}
          onPointerOver={(e) => handlePieceHover('letter-g', true, e)}
          onPointerOut={(e) => handlePieceHover('letter-g', false, e)}
          onPointerDown={(e) => beginPieceDrag('letter-g', e)}
        >
          <mesh ref={gUpperMeshRef} geometry={assets.gUpperGeom} material={assets.gMat} />
          <mesh ref={gLowerMeshRef} geometry={assets.gLowerGeom} material={assets.gMat} />
        </group>

        {/* Piece 3: Curled Vinyl Peel Corner */}
        <group
          ref={peelRef}
          position={restPositions['peel-flap']}
          onPointerOver={(e) => handlePieceHover('peel-flap', true, e)}
          onPointerOut={(e) => handlePieceHover('peel-flap', false, e)}
          onPointerDown={(e) => beginPieceDrag('peel-flap', e)}
        >
          <mesh geometry={assets.peelGeom} material={assets.peelMat} />
        </group>

        {/* Piece 4: Registration Crosshair Target */}
        <group
          ref={targetRef}
          position={restPositions['reg-target']}
          onPointerOver={(e) => handlePieceHover('reg-target', true, e)}
          onPointerOut={(e) => handlePieceHover('reg-target', false, e)}
          onPointerDown={(e) => beginPieceDrag('reg-target', e)}
        >
          <group ref={targetSpinnerRef}>
            <mesh geometry={assets.targetRingGeom} material={assets.targetDarkMat} />
            <mesh geometry={assets.targetArmGeom} material={assets.targetDarkMat} />
            <mesh
              geometry={assets.targetArmGeom}
              material={assets.targetDarkMat}
              rotation={[0, 0, Math.PI / 2]}
            />
            <mesh geometry={assets.targetDotGeom} material={assets.targetOrangeMat} />
          </group>
        </group>
      </group>

      <ContactShadows
        position={[0, -1.92, 0]}
        opacity={0.26}
        scale={14}
        blur={2.35}
        far={4.8}
        resolution={512}
        color="#1E252E"
      />
    </>
  );
}

export function HeroLogo3DCanvas({
  inView,
  exploded,
  autoReturn,
  resetSignal,
  sectionRef,
  onCursorChange,
  onActivePieceChange,
  onReady,
}: HeroLogo3DCanvasProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.04, 7.25], fov: 35 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      frameloop={inView ? 'always' : 'never'}
      onCreated={() => onReady?.()}
    >
      <SculptureRig
        exploded={exploded}
        autoReturn={autoReturn}
        resetSignal={resetSignal}
        sectionRef={sectionRef}
        onCursorChange={onCursorChange}
        onActivePieceChange={onActivePieceChange}
      />
    </Canvas>
  );
}
