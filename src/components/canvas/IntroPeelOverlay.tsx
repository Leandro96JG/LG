'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import * as THREE from 'three';
import { LGLogoMark } from '@/components/brand/LGLogoMark';
import { CmykProofBar } from '@/components/brand/RegistrationMark';
import { useSmoothScroll } from '@/components/chrome/SmoothScrollProvider';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';
import {
  createLGStickerTexture,
  paintCircularLGStickerCanvas,
} from '@/lib/lgLogoTexture';
import {
  clamp,
  computeIdleCurl,
  isQuickTap,
  projectDragToPeelProgress,
  shouldCompletePeel,
} from '@/lib/peelMath';
import {
  stickerPeelFragmentShader,
  stickerPeelVertexShader,
} from '@/shaders/stickerPeel';

interface PeelMeshProps {
  progressRef: MutableRefObject<number>;
  isDraggingRef: MutableRefObject<boolean>;
  isCompletingRef: MutableRefObject<boolean>;
  onFrameProgress: (value: number) => void;
  onReady: () => void;
}

const STICKER_DIAMETER = 2.05;
const MOBILE_STICKER_DIAMETER = 208;
const MOBILE_OR_COARSE_QUERY = '(max-width: 767px), (pointer: coarse)';
const HOLE_MASK_VALUE =
  'radial-gradient(circle var(--hole-r, 0px) at 50% 50%, transparent 98.5%, black 100%)';

function StickerPeelMesh({
  progressRef,
  isDraggingRef,
  isCompletingRef,
  onFrameProgress,
  onReady,
}: PeelMeshProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const textureLoadedRef = useRef(false);
  const readySentRef = useRef(false);
  const { canvas, texture } = useMemo(() => createLGStickerTexture(), []);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.src = '/brand/lg-logo-mark.jpg';
    img.onload = () => {
      if (!active) return;
      paintCircularLGStickerCanvas(canvas, img);
      texture.needsUpdate = true;
      textureLoadedRef.current = true;
    };

    return () => {
      active = false;
      texture.dispose();
    };
  }, [canvas, texture]);

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uPeelProgress: { value: 0.09 },
      uCurlRadius: { value: 0.24 },
      uSize: { value: new THREE.Vector2(STICKER_DIAMETER, STICKER_DIAMETER) },
      uOpacity: { value: 1.0 },
    }),
    [texture],
  );

  useFrame((state) => {
    if (!isDraggingRef.current && !isCompletingRef.current) {
      progressRef.current = computeIdleCurl(state.clock.elapsedTime);
    }

    const p = progressRef.current;
    onFrameProgress(p);

    if (materialRef.current) {
      const u = materialRef.current.uniforms;
      if (u.uPeelProgress) u.uPeelProgress.value = p;
      if (u.uOpacity) {
        u.uOpacity.value = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.3) : 1;
      }
    }

    if (shadowRef.current) {
      const mat = shadowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 0.14 * (1 - p * 1.1));
      shadowRef.current.scale.setScalar(Math.max(0.7, 1 - p * 0.18));
    }

    if (textureLoadedRef.current && !readySentRef.current) {
      readySentRef.current = true;
      onReady();
    }
  });

  return (
    <group>
      {/* Circular contact drop shadow */}
      <mesh ref={shadowRef} position={[0.04, -0.06, -0.04]}>
        <circleGeometry args={[STICKER_DIAMETER * 0.485, 64]} />
        <meshBasicMaterial color="#1E252E" transparent opacity={0.14} depthWrite={false} />
      </mesh>

      {/* Deformable circular vinyl sticker mesh */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[STICKER_DIAMETER, STICKER_DIAMETER, 96, 96]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={stickerPeelVertexShader}
          fragmentShader={stickerPeelFragmentShader}
          uniforms={uniforms}
          side={THREE.DoubleSide}
          transparent
        />
      </mesh>
    </group>
  );
}

interface IntroPeelOverlayProps {
  visible: boolean;
  onPortalProgress?: (portalProgress: number) => void;
  onComplete: () => void;
}

export function IntroPeelOverlay({
  visible,
  onPortalProgress,
  onComplete,
}: IntroPeelOverlayProps) {
  const { stopScroll, startScroll } = useSmoothScroll();
  const reducedMotion = useReducedMotion();
  const webglSupported = useWebGLSupport();

  const [isMobileOrCoarse, setIsMobileOrCoarse] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(MOBILE_OR_COARSE_QUERY).matches;
  });
  const [canvasReady, setCanvasReady] = useState(false);

  const progressRef = useRef<number>(0.09);
  const portalExpandRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const isCompletingRef = useRef<boolean>(false);
  const lastHoleRef = useRef<number>(0);
  const lastBgAlphaRef = useRef<number>(1);
  const lastExpandRef = useRef<number>(0);
  const statusLabelRef = useRef<string>('ARRASTRA O TOCA PARA DESPEGAR');
  const dragStartRef = useRef<{ x: number; y: number; baseProgress: number; time: number } | null>(
    null,
  );
  const backdropRef = useRef<HTMLDivElement>(null);
  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const bgSvgRef = useRef<SVGSVGElement>(null);
  const mobilePeelGroupRef = useRef<HTMLDivElement>(null);
  const frontClipRef = useRef<HTMLDivElement>(null);
  const frontInnerRef = useRef<HTMLDivElement>(null);
  const backClipRef = useRef<HTMLDivElement>(null);
  const backInnerRef = useRef<HTMLDivElement>(null);
  const mobileFoldShadowRef = useRef<HTMLDivElement>(null);
  const mobileShadowRef = useRef<HTMLDivElement>(null);
  const activeTweenRef = useRef<gsap.core.Tween | null>(null);
  const portalTweenRef = useRef<gsap.core.Timeline | null>(null);
  const idleTweenRef = useRef<gsap.core.Timeline | null>(null);

  const [cursorMode, setCursorMode] = useState<'peel' | 'grabbing'>('peel');
  const [statusLabel, setStatusLabel] = useState('ARRASTRA O TOCA PARA DESPEGAR');

  const updateStatusLabel = useCallback((next: string) => {
    if (statusLabelRef.current === next) return;
    statusLabelRef.current = next;
    setStatusLabel(next);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_OR_COARSE_QUERY);
    setIsMobileOrCoarse(mq.matches);
    const onChange = (event: MediaQueryListEvent) => {
      setIsMobileOrCoarse(event.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const applyMobilePeelTransforms = useCallback((peelP: number) => {
    const p = clamp(peelP, 0, 1.05);
    const c = p * MOBILE_STICKER_DIAMETER;
    const foldX = MOBILE_STICKER_DIAMETER - c;

    if (frontClipRef.current) {
      frontClipRef.current.style.transform = `translate3d(${(-c).toFixed(2)}px, 0, 0)`;
    }
    if (frontInnerRef.current) {
      frontInnerRef.current.style.transform = `translate3d(${c.toFixed(2)}px, 0, 0)`;
    }
    if (backClipRef.current) {
      backClipRef.current.style.transform = `translate3d(${(-c).toFixed(2)}px, 0, 0)`;
    }
    if (backInnerRef.current) {
      backInnerRef.current.style.transform = `translate3d(${foldX.toFixed(2)}px, 0, 0)`;
    }
    if (mobileFoldShadowRef.current) {
      const creaseShadowOpacity = clamp(p * 4, 0, 1);
      mobileFoldShadowRef.current.style.opacity = creaseShadowOpacity.toFixed(3);
    }
    if (mobilePeelGroupRef.current) {
      const groupOpacity = p > 0.75 ? Math.max(0, 1 - (p - 0.75) / 0.3) : 1;
      mobilePeelGroupRef.current.style.opacity = groupOpacity.toFixed(3);
    }
    if (mobileShadowRef.current) {
      const shadowOpacity = Math.max(0, 1 - clamp((p - 0.08) / 0.62, 0, 1));
      mobileShadowRef.current.style.opacity = shadowOpacity.toFixed(3);
    }
  }, []);

  const useLightweightMode = isMobileOrCoarse || reducedMotion || webglSupported === false;

  const startMobileIdleBreath = useCallback(() => {
    idleTweenRef.current?.kill();
    if (!visible || !useLightweightMode || reducedMotion) return;
    if (isDraggingRef.current || isCompletingRef.current) return;

    const proxy = { p: progressRef.current };
    const tl = gsap.timeline();
    tl.to(proxy, {
      p: 0.105,
      duration: 0.75,
      ease: 'sine.inOut',
      onUpdate: () => {
        if (isDraggingRef.current || isCompletingRef.current) return;
        progressRef.current = proxy.p;
        applyMobilePeelTransforms(proxy.p);
      },
    }).to(proxy, {
      p: 0.075,
      duration: 1.45,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      onUpdate: () => {
        if (isDraggingRef.current || isCompletingRef.current) return;
        progressRef.current = proxy.p;
        applyMobilePeelTransforms(proxy.p);
      },
    });
    idleTweenRef.current = tl;
  }, [visible, useLightweightMode, reducedMotion, applyMobilePeelTransforms]);

  // Lock Lenis scroll while Intro overlay is mounted
  useEffect(() => {
    if (!visible) return;
    stopScroll();
    progressRef.current = 0.09;
    portalExpandRef.current = 0;
    isDraggingRef.current = false;
    isCompletingRef.current = false;
    lastHoleRef.current = 0;
    lastBgAlphaRef.current = 1;
    lastExpandRef.current = 0;
    setCanvasReady(false);
    updateStatusLabel('ARRASTRA O TOCA PARA DESPEGAR');
    applyMobilePeelTransforms(0.09);

    if (backdropRef.current) {
      backdropRef.current.style.setProperty('--hole-r', '0px');
      backdropRef.current.style.maskImage = '';
      backdropRef.current.style.webkitMaskImage = '';
    }
    if (bgSvgRef.current) {
      bgSvgRef.current.style.opacity = '1';
    }

    onPortalProgress?.(0);

    return () => {
      idleTweenRef.current?.kill();
      activeTweenRef.current?.kill();
      portalTweenRef.current?.kill();
      startScroll();
    };
  }, [
    visible,
    stopScroll,
    startScroll,
    onPortalProgress,
    updateStatusLabel,
    applyMobilePeelTransforms,
  ]);

  // Start subtle idle vinyl lip breathing on mobile/lightweight mode
  useEffect(() => {
    startMobileIdleBreath();
    return () => {
      idleTweenRef.current?.kill();
    };
  }, [startMobileIdleBreath]);

  // Illustrative background cut lines & drafting geometry animation
  useEffect(() => {
    const svg = bgSvgRef.current;
    if (!visible || !svg || reducedMotion) return;

    if (isMobileOrCoarse) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          svg,
          { opacity: 0 },
          { opacity: 1, duration: 0.45, ease: 'power2.out' },
        );
      }, svg);
      return () => ctx.revert();
    }

    const ctx = gsap.context(() => {
      const drawPaths = gsap.utils.toArray<SVGGeometryElement>(
        svg.querySelectorAll('[data-intro-draw]'),
      );
      drawPaths.forEach((path, idx) => {
        const length = path.getTotalLength();
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.15,
          delay: 0.08 + idx * 0.09,
          ease: 'power3.out',
        });
      });

      gsap.fromTo(
        svg.querySelectorAll('[data-intro-node]'),
        { scale: 0, opacity: 0, transformOrigin: 'center center' },
        {
          scale: 1,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          delay: 0.35,
          ease: 'back.out(1.7)',
        },
      );
    }, svg);

    return () => ctx.revert();
  }, [visible, reducedMotion, isMobileOrCoarse]);

  const updateHoleMask = useCallback(
    (peelP: number, expandP: number) => {
      const backdrop = backdropRef.current;
      if (!backdrop) return;

      const dragT = Math.max(0, Math.min(1, (peelP - 0.13) / 0.42));

      // Fast-path: zero layout reads and zero DOM/CSS mutations while resting idle
      if (dragT === 0 && expandP === 0) {
        if (lastHoleRef.current > 0.25) {
          lastHoleRef.current = 0;
          backdrop.style.setProperty('--hole-r', '0px');
          backdrop.style.maskImage = '';
          backdrop.style.webkitMaskImage = '';
        }
        if (bgSvgRef.current && Math.abs(1 - lastBgAlphaRef.current) > 0.005) {
          lastBgAlphaRef.current = 1;
          bgSvgRef.current.style.opacity = '1';
        }
        if (lastExpandRef.current > 0.001) {
          lastExpandRef.current = 0;
          onPortalProgress?.(0);
        }
        return;
      }

      const stickerRadius = useLightweightMode
        ? MOBILE_STICKER_DIAMETER * 0.48
        : (stageWrapperRef.current?.clientWidth ?? 320) * 0.29;
      const maxViewportRadius =
        Math.hypot(window.innerWidth, window.innerHeight) * 0.65;

      const dragHole = dragT * stickerRadius;
      const easedExpand = expandP * expandP * (3 - 2 * expandP);
      const holeRadius =
        dragHole + easedExpand * (maxViewportRadius - dragHole);

      if (Math.abs(holeRadius - lastHoleRef.current) > 0.25) {
        const hadMask = lastHoleRef.current > 0.25;
        const needsMask = holeRadius > 0.25;
        lastHoleRef.current = holeRadius;

        if (needsMask && !hadMask) {
          backdrop.style.maskImage = HOLE_MASK_VALUE;
          backdrop.style.webkitMaskImage = HOLE_MASK_VALUE;
        } else if (!needsMask && hadMask) {
          backdrop.style.maskImage = '';
          backdrop.style.webkitMaskImage = '';
        }

        backdrop.style.setProperty('--hole-r', `${holeRadius.toFixed(1)}px`);
      }

      // Fade illustrative background lines gently as the portal opens
      const bgAlpha = Math.max(0, 1 - easedExpand * 1.35);
      if (bgSvgRef.current && Math.abs(bgAlpha - lastBgAlphaRef.current) > 0.005) {
        lastBgAlphaRef.current = bgAlpha;
        bgSvgRef.current.style.opacity = bgAlpha.toFixed(3);
      }

      if (Math.abs(easedExpand - lastExpandRef.current) > 0.001) {
        lastExpandRef.current = easedExpand;
        onPortalProgress?.(easedExpand);
      }
    },
    [onPortalProgress, useLightweightMode],
  );

  const handleFrameProgress = useCallback(
    (p: number) => {
      updateHoleMask(p, portalExpandRef.current);
    },
    [updateHoleMask],
  );

  const triggerAutoPeel = useCallback(
    (duration = 0.78) => {
      if (isCompletingRef.current) return;
      isCompletingRef.current = true;
      isDraggingRef.current = false;
      setCursorMode('peel');
      updateStatusLabel('ABRIENDO PORTAL...');

      idleTweenRef.current?.kill();
      activeTweenRef.current?.kill();
      portalTweenRef.current?.kill();

      if (useLightweightMode) {
        const effectiveDuration = reducedMotion ? 0.25 : Math.min(duration, 0.64);
        const proxy = { p: progressRef.current, expand: 0 };
        const tl = gsap.timeline({
          onComplete: () => {
            onPortalProgress?.(1);
            startScroll();
            onComplete();
          },
        });

        tl.to(proxy, {
          p: 1.05,
          duration: effectiveDuration * 0.68,
          ease: 'power2.inOut',
          onUpdate: () => {
            progressRef.current = proxy.p;
            applyMobilePeelTransforms(proxy.p);
          },
        });

        tl.to(
          proxy,
          {
            expand: 1,
            duration: effectiveDuration * 0.85,
            ease: 'power3.inOut',
            onUpdate: () => {
              portalExpandRef.current = proxy.expand;
              updateHoleMask(progressRef.current, proxy.expand);
            },
          },
          effectiveDuration * 0.2,
        );

        portalTweenRef.current = tl;
        return;
      }

      const proxy = { p: progressRef.current, expand: 0 };
      const tl = gsap.timeline({
        onComplete: () => {
          onPortalProgress?.(1);
          startScroll();
          onComplete();
        },
      });

      // Phase 1: peel circular sticker away cleanly
      tl.to(proxy, {
        p: 1.08,
        duration: duration * 0.72,
        ease: 'power2.inOut',
        onUpdate: () => {
          progressRef.current = proxy.p;
        },
      });

      // Phase 2 (overlapping): circular hole zooms outward to reveal full page
      tl.to(
        proxy,
        {
          expand: 1,
          duration: duration * 0.88,
          ease: 'power3.inOut',
          onUpdate: () => {
            portalExpandRef.current = proxy.expand;
            updateHoleMask(progressRef.current, proxy.expand);
          },
        },
        duration * 0.22,
      );

      portalTweenRef.current = tl;
    },
    [
      useLightweightMode,
      reducedMotion,
      startScroll,
      onComplete,
      onPortalProgress,
      updateHoleMask,
      updateStatusLabel,
      applyMobilePeelTransforms,
    ],
  );

  const springBackToIdle = useCallback(() => {
    idleTweenRef.current?.kill();
    activeTweenRef.current?.kill();
    const proxy = { p: progressRef.current };
    activeTweenRef.current = gsap.to(proxy, {
      p: 0.09,
      duration: 0.55,
      ease: 'elastic.out(1, 0.65)',
      onUpdate: () => {
        progressRef.current = proxy.p;
        if (useLightweightMode) {
          applyMobilePeelTransforms(proxy.p);
          updateHoleMask(proxy.p, 0);
        }
      },
      onComplete: () => {
        updateStatusLabel('ARRASTRA O TOCA PARA DESPEGAR');
        startMobileIdleBreath();
      },
    });
  }, [
    useLightweightMode,
    applyMobilePeelTransforms,
    updateHoleMask,
    updateStatusLabel,
    startMobileIdleBreath,
  ]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isCompletingRef.current) return;
    if (e.target instanceof Element && e.target.closest('[data-skip-intro]')) return;

    idleTweenRef.current?.kill();
    activeTweenRef.current?.kill();
    isDraggingRef.current = true;
    setCursorMode('grabbing');
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      baseProgress: progressRef.current,
      time: performance.now(),
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !dragStartRef.current || isCompletingRef.current) return;
    const span = Math.min(window.innerWidth, window.innerHeight) * 0.45;
    const nextProgress = projectDragToPeelProgress(
      dragStartRef.current.x,
      dragStartRef.current.y,
      e.clientX,
      e.clientY,
      span,
      dragStartRef.current.baseProgress,
    );
    progressRef.current = nextProgress;

    if (useLightweightMode) {
      applyMobilePeelTransforms(nextProgress);
      updateHoleMask(nextProgress, portalExpandRef.current);
    }

    if (nextProgress > 0.28) {
      updateStatusLabel('SUELTA PARA ENTRAR ↗');
    } else {
      updateStatusLabel('SIGUE DESPEGANDO...');
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !dragStartRef.current || isCompletingRef.current) return;
    const start = dragStartRef.current;
    isDraggingRef.current = false;
    dragStartRef.current = null;
    setCursorMode('peel');

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (isQuickTap(start.x, start.y, e.clientX, e.clientY)) {
      triggerAutoPeel(useLightweightMode ? 0.62 : 0.88);
      return;
    }

    const elapsedSec = Math.max(0.05, (performance.now() - start.time) / 1000);
    const velocity = (progressRef.current - start.baseProgress) / elapsedSec;

    if (shouldCompletePeel(progressRef.current, velocity)) {
      triggerAutoPeel(useLightweightMode ? 0.56 : 0.72);
    } else {
      springBackToIdle();
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerAutoPeel(0.75);
    }
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pantalla de entrada LG — despegar sticker para entrar"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      data-cursor={cursorMode}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center select-none touch-none outline-none"
    >
      {/* Matte paper backdrop with dynamic circular portal cutout revealing the site underneath */}
      <div
        ref={backdropRef}
        className="absolute inset-0 bg-paper print-grid-subtle pointer-events-none"
        style={{ '--hole-r': '0px' } as CSSProperties}
      >
        {/* Illustrative animated cut-lines & technical drafting geometry */}
        <svg
          ref={bgSvgRef}
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          {/* Crosshair cut guides radiating from center */}
          <path
            data-intro-draw
            d="M 0 450 H 540"
            stroke="#1E252E"
            strokeOpacity="0.14"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <path
            data-intro-draw
            d="M 1440 450 H 900"
            stroke="#1E252E"
            strokeOpacity="0.14"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <path
            data-intro-draw
            d="M 720 0 V 270"
            stroke="#1E252E"
            strokeOpacity="0.12"
            strokeWidth="1.2"
          />
          <path
            data-intro-draw
            d="M 720 900 V 630"
            stroke="#1E252E"
            strokeOpacity="0.12"
            strokeWidth="1.2"
          />

          {/* Flowing Bezier cut arcs */}
          <path
            data-intro-draw
            d="M 60 180 C 280 180 320 350 530 350"
            stroke="#FA5A00"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          <path
            data-intro-draw
            d="M 1380 720 C 1160 720 1120 550 910 550"
            stroke="#FA5A00"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          <path
            data-intro-draw
            d="M 140 760 C 340 720 420 580 560 560"
            stroke="#1E252E"
            strokeOpacity="0.14"
            strokeWidth="1.2"
          />
          <path
            data-intro-draw
            d="M 1300 140 C 1100 180 1020 320 880 340"
            stroke="#1E252E"
            strokeOpacity="0.14"
            strokeWidth="1.2"
          />

          {/* Orbiting concentric drafting rings around the central sticker */}
          <circle
            cx="720"
            cy="450"
            r="172"
            stroke="#1E252E"
            strokeOpacity="0.16"
            strokeWidth="1.2"
            strokeDasharray="10 10"
            className="origin-[720px_450px] animate-spin [animation-duration:48s]"
          />
          <circle
            cx="720"
            cy="450"
            r="224"
            stroke="#FA5A00"
            strokeOpacity="0.24"
            strokeWidth="1.1"
            strokeDasharray="4 14"
            className="origin-[720px_450px] animate-spin [animation-direction:reverse] [animation-duration:64s]"
          />

          {/* Corner crop marks */}
          <path data-intro-draw d="M 64 94 V 64 H 94" stroke="#1E252E" strokeOpacity="0.28" strokeWidth="1.5" />
          <path data-intro-draw d="M 1346 64 H 1376 V 94" stroke="#1E252E" strokeOpacity="0.28" strokeWidth="1.5" />
          <path data-intro-draw d="M 64 806 V 836 H 94" stroke="#1E252E" strokeOpacity="0.28" strokeWidth="1.5" />
          <path data-intro-draw d="M 1346 836 H 1376 V 806" stroke="#1E252E" strokeOpacity="0.28" strokeWidth="1.5" />

          {/* Technical anchor nodes & micro drafting silhouettes */}
          <g data-intro-node>
            <circle cx="530" cy="350" r="5" fill="#FFFFFF" stroke="#FA5A00" strokeWidth="2" />
            <circle cx="910" cy="550" r="5" fill="#FA5A00" />
            <circle cx="560" cy="560" r="4" fill="#1E252E" fillOpacity="0.45" />
            <circle cx="880" cy="340" r="4" fill="#1E252E" fillOpacity="0.45" />
          </g>

          {/* Subtle floating code / drafting marks */}
          <g data-intro-node fill="#8C95A2" fillOpacity="0.6" fontFamily="monospace" fontSize="13">
            <text x="230" y="160">&lt;/&gt;</text>
            <text x="1180" y="750">{'{ }'}</text>
            <text x="210" y="745">⌖ 01</text>
            <text x="1150" y="165">0.1MM</text>
          </g>
        </svg>
      </div>

      {/* Top-right bar only (left side intentionally left completely clean) */}
      <div className="absolute top-0 inset-x-0 z-20 mx-auto w-full max-w-5xl px-6 sm:px-10 pt-5 flex items-center justify-end pointer-events-none">
        <div className="inline-flex items-center gap-3">
          <CmykProofBar />
          <button
            type="button"
            data-skip-intro="true"
            data-cursor="pointer"
            onClick={() => triggerAutoPeel(0.75)}
            className="pointer-events-auto font-mono text-[11px] tracking-[0.14em] uppercase text-ink-secondary hover:text-orange transition-colors px-2 py-1"
          >
            SALTAR INTRO →
          </button>
        </div>
      </div>

      {/* Main Compact Circular Sticker Stage (exact 50% viewport center matching portal mask) */}
      <div className="relative z-10 w-full flex items-center justify-center">
        {useLightweightMode ? (
          <div
            ref={stageWrapperRef}
            data-cursor="peel"
            className="relative w-[208px] h-[208px] flex items-center justify-center"
          >
            {/* Subtle GPU-composited contact drop shadow */}
            <div
              ref={mobileShadowRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full will-change-[transform,opacity]"
              style={{
                background:
                  'radial-gradient(circle, rgba(30,37,46,0.2) 0%, rgba(30,37,46,0.07) 60%, transparent 74%)',
                transform: 'translate3d(4px, 7px, 0)',
              }}
            />

            {/* +45deg peel coordinate frame (+X = bottom-right, -X = top-left) */}
            <div
              ref={mobilePeelGroupRef}
              className="relative w-[208px] h-[208px] rotate-45 will-change-[opacity]"
            >
              {/* Layer A: Stuck front disc clipped cleanly at crease x_fold = D - c */}
              <div className="absolute inset-0 rounded-full overflow-hidden">
                <div
                  ref={frontClipRef}
                  className="absolute inset-0 overflow-hidden will-change-transform"
                >
                  <div
                    ref={frontInnerRef}
                    className="w-full h-full will-change-transform"
                  >
                    {/* Upright circular vinyl sticker face (-45deg counter-rotation) */}
                    <div className="relative w-full h-full -rotate-45 rounded-full bg-vinyl border border-diecut flex items-center justify-center p-6 overflow-hidden">
                      <span
                        aria-hidden="true"
                        className="absolute inset-2 rounded-full border border-diecut/80 pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-4 rounded-full border border-dashed border-diecut pointer-events-none"
                      />
                      {/* Four cardinal micro-registration ticks */}
                      <span
                        aria-hidden="true"
                        className="absolute top-2.5 left-1/2 -translate-x-1/2 w-px h-2 bg-guide/70"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-px h-2 bg-guide/70"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-2 h-px bg-guide/70"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-2 h-px bg-guide/70"
                      />

                      <LGLogoMark className="w-28 h-28" />

                      {/* Bottom-right peel corner cue */}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-5 right-5 font-mono text-xs font-semibold text-orange pointer-events-none"
                      >
                        ↗
                      </span>
                    </div>
                  </div>

                  {/* Fold-cast contact shadow strip right along crease x_fold = D - c */}
                  <div
                    ref={mobileFoldShadowRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 bottom-0 right-0 w-7"
                    style={{
                      background:
                        'linear-gradient(to right, rgba(30, 37, 46, 0) 0%, rgba(30, 37, 46, 0.08) 55%, rgba(30, 37, 46, 0.24) 100%)',
                    }}
                  />
                </div>
              </div>

              {/* Layer B: Folded circular vinyl backing crescent */}
              <div
                ref={backClipRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
              >
                <div
                  ref={backInnerRef}
                  className="w-full h-full will-change-transform"
                >
                  <div
                    className="w-full h-full rounded-full border border-[#D8DCE2]"
                    style={{
                      background:
                        'linear-gradient(105deg, #EAECEF 0%, #FFFFFF 18%, #F6F6F3 52%, #FFFFFF 82%, #E5E7EB 100%)',
                      boxShadow:
                        '-8px 0 14px -2px rgba(30, 37, 46, 0.18), inset -8px 0 14px rgba(30, 37, 46, 0.06), inset 2px 0 6px rgba(255, 255, 255, 0.92)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={stageWrapperRef}
            className="w-[300px] h-[300px] sm:w-[350px] sm:h-[350px] relative flex items-center justify-center"
          >
            {/* Seamless static sticker underlayer visible until WebGL texture & first frame render */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute w-[200px] h-[200px] sm:w-[214px] sm:h-[214px] rounded-full bg-vinyl border border-diecut shadow-sticker-lift flex items-center justify-center p-6 transition-opacity duration-150 ${
                canvasReady ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <span className="absolute inset-2 rounded-full border border-diecut/80 pointer-events-none" />
              <span className="absolute inset-4 rounded-full border border-dashed border-diecut pointer-events-none" />
              <LGLogoMark className="w-28 h-28" />
            </div>

            <Canvas
              dpr={[1, 1.75]}
              camera={{ position: [0, 0, 5.2], fov: 36 }}
              gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
            >
              <StickerPeelMesh
                progressRef={progressRef}
                isDraggingRef={isDraggingRef}
                isCompletingRef={isCompletingRef}
                onFrameProgress={handleFrameProgress}
                onReady={() => setCanvasReady(true)}
              />
            </Canvas>
          </div>
        )}
      </div>

      {/* Bottom cue */}
      <div className="absolute bottom-0 inset-x-0 z-20 pb-8 sm:pb-10 flex flex-col items-center gap-2 pointer-events-none">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-vinyl/95 border border-diecut shadow-xs font-mono text-[11px] tracking-[0.15em] text-ink">
          <span className="w-1.5 h-1.5 rounded-full bg-orange" />
          <span>{statusLabel}</span>
        </div>
        <span className="font-mono text-[10px] tracking-[0.14em] text-guide">
          DESPEGA LA ESQUINA ↗ O TOCA EL STICKER
        </span>
      </div>
    </div>
  );
}
