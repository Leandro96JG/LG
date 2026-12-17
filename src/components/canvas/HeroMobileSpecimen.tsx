'use client';

import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  clampNumber,
  computeMobileLayerTransforms,
  type SculpturePieceId,
} from '@/lib/heroSculptureMath';
import {
  LG_CROSSHAIR_SPEC,
  LG_LOGO_VIEWBOX,
  LG_SVG_PATHS,
} from '@/lib/lgLogoGeometry';

export interface HeroMobileSpecimenProps {
  interactive?: boolean;
  staticPreview?: boolean;
  readyToAnimate?: boolean;
  sectionRef?: RefObject<HTMLElement | null>;
}

const INITIAL_TRANSFORMS = computeMobileLayerTransforms(0, 0, 0, false, 0);

/**
 * Free-bleed 2.5D die-cut LG monogram resting directly on the paper sheet (zero card chrome or captions).
 * Features physical extruded vinyl thickness, GPU-composited drop shadow, and a ghost die-cut outline
 * revealed underneath when pieces separate on scroll, tap, or horizontal tilt.
 */
export function HeroMobileSpecimen({
  interactive = true,
  staticPreview = false,
  readyToAnimate = true,
  sectionRef,
}: HeroMobileSpecimenProps) {
  const reducedMotion = useReducedMotion();
  const isLiveInteractive = interactive && !staticPreview && !reducedMotion;

  const [isExpanded, setIsExpanded] = useState(false);
  const uid = useId().replace(/:/g, '');

  const rigRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const layerLRef = useRef<HTMLDivElement>(null);
  const layerGRef = useRef<HTMLDivElement>(null);
  const layerPeelRef = useRef<HTMLDivElement>(null);
  const layerTargetRef = useRef<HTMLDivElement>(null);

  const initialSettle = isLiveInteractive && !readyToAnimate ? 0.85 : 0;

  const targetRef = useRef({
    scroll: 0,
    tiltX: 0,
    tiltY: 0,
    expanded: 0,
    settle: initialSettle,
  });

  const currentRef = useRef({
    scroll: 0,
    tiltX: 0,
    tiltY: 0,
    expanded: 0,
    settle: initialSettle,
  });

  const rafIdRef = useRef(0);
  const lastTimeRef = useRef(0);

  const swipeStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);

  const applyCurrentTransforms = useCallback(() => {
    const cur = currentRef.current;
    const transforms = computeMobileLayerTransforms(
      cur.scroll,
      cur.tiltX,
      cur.tiltY,
      cur.expanded >= 0.5,
      cur.settle,
    );

    // Blend smoothly between assembled & expanded when animating expanded state manually
    const isBlendingExpand = cur.expanded > 0.001 && cur.expanded < 0.999;
    let finalTransforms = transforms;
    if (isBlendingExpand) {
      const t0 = computeMobileLayerTransforms(cur.scroll, cur.tiltX, cur.tiltY, false, cur.settle);
      const t1 = computeMobileLayerTransforms(cur.scroll, cur.tiltX, cur.tiltY, true, cur.settle);
      const w = cur.expanded;
      const lerp = (a: number, b: number) => a + (b - a) * w;
      const lerpLayer = (id: SculpturePieceId) => ({
        tx: lerp(t0.layers[id].tx, t1.layers[id].tx),
        ty: lerp(t0.layers[id].ty, t1.layers[id].ty),
        tz: lerp(t0.layers[id].tz, t1.layers[id].tz),
        rotZ: lerp(t0.layers[id].rotZ, t1.layers[id].rotZ),
        scale: lerp(t0.layers[id].scale, t1.layers[id].scale),
      });

      finalTransforms = {
        cardRotX: lerp(t0.cardRotX, t1.cardRotX),
        cardRotY: lerp(t0.cardRotY, t1.cardRotY),
        factor: lerp(t0.factor, t1.factor),
        ghostOpacity: lerp(t0.ghostOpacity, t1.ghostOpacity),
        shadow: {
          tx: lerp(t0.shadow.tx, t1.shadow.tx),
          ty: lerp(t0.shadow.ty, t1.shadow.ty),
          opacity: lerp(t0.shadow.opacity, t1.shadow.opacity),
          scale: lerp(t0.shadow.scale, t1.shadow.scale),
        },
        layers: {
          'letter-l': lerpLayer('letter-l'),
          'letter-g': lerpLayer('letter-g'),
          'peel-flap': lerpLayer('peel-flap'),
          'reg-target': lerpLayer('reg-target'),
        },
      };
    }

    if (rigRef.current) {
      rigRef.current.style.transform = `perspective(960px) rotateX(${finalTransforms.cardRotX.toFixed(3)}deg) rotateY(${finalTransforms.cardRotY.toFixed(3)}deg)`;
    }

    if (ghostRef.current) {
      ghostRef.current.style.opacity = finalTransforms.ghostOpacity.toFixed(3);
    }

    if (shadowRef.current) {
      const s = finalTransforms.shadow;
      shadowRef.current.style.transform = `translate3d(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px, 1px) scale(${s.scale.toFixed(4)})`;
      shadowRef.current.style.opacity = s.opacity.toFixed(3);
    }

    const applyLayer = (el: HTMLDivElement | null, id: SculpturePieceId) => {
      if (!el) return;
      const t = finalTransforms.layers[id];
      el.style.transform = `translate3d(${t.tx.toFixed(2)}px, ${t.ty.toFixed(2)}px, ${t.tz.toFixed(2)}px) rotate(${t.rotZ.toFixed(2)}deg) scale(${t.scale.toFixed(4)})`;
    };

    applyLayer(layerLRef.current, 'letter-l');
    applyLayer(layerGRef.current, 'letter-g');
    applyLayer(layerPeelRef.current, 'peel-flap');
    applyLayer(layerTargetRef.current, 'reg-target');
  }, []);

  const stopLoop = useCallback(() => {
    if (rafIdRef.current !== 0) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = 0;
    }
    lastTimeRef.current = 0;
  }, []);

  const stepLoop = useCallback(
    (now: number) => {
      const prevTime = lastTimeRef.current || now;
      lastTimeRef.current = now;
      const dt = clampNumber((now - prevTime) / 1000, 0.001, 0.05);

      const tgt = targetRef.current;
      const cur = currentRef.current;

      const fastAlpha = 1 - Math.exp(-dt * 12.5);
      const settleAlpha = 1 - Math.exp(-dt * 5.2);

      cur.scroll += (tgt.scroll - cur.scroll) * fastAlpha;
      cur.tiltX += (tgt.tiltX - cur.tiltX) * fastAlpha;
      cur.tiltY += (tgt.tiltY - cur.tiltY) * fastAlpha;
      cur.expanded += (tgt.expanded - cur.expanded) * fastAlpha;
      cur.settle += (tgt.settle - cur.settle) * settleAlpha;

      const maxDelta = Math.max(
        Math.abs(tgt.scroll - cur.scroll),
        Math.abs(tgt.tiltX - cur.tiltX),
        Math.abs(tgt.tiltY - cur.tiltY),
        Math.abs(tgt.expanded - cur.expanded),
        Math.abs(tgt.settle - cur.settle),
      );

      if (maxDelta < 0.0008) {
        cur.scroll = tgt.scroll;
        cur.tiltX = tgt.tiltX;
        cur.tiltY = tgt.tiltY;
        cur.expanded = tgt.expanded;
        cur.settle = tgt.settle;
        applyCurrentTransforms();
        stopLoop();
        return;
      }

      applyCurrentTransforms();
      rafIdRef.current = window.requestAnimationFrame(stepLoop);
    },
    [applyCurrentTransforms, stopLoop],
  );

  const startLoop = useCallback(() => {
    if (!isLiveInteractive || rafIdRef.current !== 0) return;
    lastTimeRef.current = 0;
    rafIdRef.current = window.requestAnimationFrame(stepLoop);
  }, [isLiveInteractive, stepLoop]);

  // Trigger physical landing into die-cut slot once intro peel finishes
  useEffect(() => {
    if (!isLiveInteractive) {
      targetRef.current.settle = 0;
      currentRef.current.settle = 0;
      targetRef.current.expanded = 0;
      currentRef.current.expanded = 0;
      targetRef.current.tiltX = 0;
      currentRef.current.tiltX = 0;
      targetRef.current.tiltY = 0;
      currentRef.current.tiltY = 0;
      stopLoop();
      applyCurrentTransforms();
      return;
    }

    if (!readyToAnimate) {
      targetRef.current.settle = 0.85;
      currentRef.current.settle = 0.85;
      applyCurrentTransforms();
      return;
    }

    targetRef.current.settle = 0;
    startLoop();
  }, [applyCurrentTransforms, isLiveInteractive, readyToAnimate, startLoop, stopLoop]);

  // Sync silent tap state with target
  useEffect(() => {
    if (!isLiveInteractive) return;
    targetRef.current.expanded = isExpanded ? 1 : 0;
    startLoop();
  }, [isExpanded, isLiveInteractive, startLoop]);

  // Passive native scroll parallax (zero React re-renders, pan-y untouched)
  useEffect(() => {
    if (!isLiveInteractive) return;

    const onScroll = () => {
      const sectionEl = sectionRef?.current;
      if (sectionEl) {
        const rect = sectionEl.getBoundingClientRect();
        const span = Math.max(window.innerHeight * 0.65, rect.height * 0.7);
        targetRef.current.scroll = clampNumber(-rect.top / span, 0, 1);
      } else {
        targetRef.current.scroll = clampNumber(
          window.scrollY / Math.max(1, window.innerHeight * 0.7),
          0,
          1,
        );
      }
      startLoop();
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      stopLoop();
    };
  }, [isLiveInteractive, sectionRef, startLoop, stopLoop]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isLiveInteractive) return;
    swipeStartRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isLiveInteractive || !swipeStartRef.current) return;
    if (swipeStartRef.current.pointerId !== e.pointerId) return;

    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;

    if (Math.hypot(dx, dy) > 10) {
      swipeStartRef.current.moved = true;
    }

    // Horizontal tilt only when dragging intentionally more horizontally than vertically
    if (Math.abs(dx) > Math.abs(dy) * 0.85) {
      targetRef.current.tiltX = clampNumber(dx / 95, -1, 1);
      targetRef.current.tiltY = clampNumber(-dy / 160, -0.5, 0.5);
      startLoop();
    }
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isLiveInteractive) return;
    const start = swipeStartRef.current;
    swipeStartRef.current = null;

    targetRef.current.tiltX = 0;
    targetRef.current.tiltY = 0;
    startLoop();

    if (start && start.pointerId === e.pointerId) {
      const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (!start.moved && dist <= 12) {
        setIsExpanded((prev) => !prev);
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!isLiveInteractive) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsExpanded((prev) => !prev);
    }
  };

  const gradLId = `lg-l-grad-${uid}`;
  const gradGId = `lg-g-grad-${uid}`;
  const gradPeelId = `lg-peel-grad-${uid}`;

  return (
    <div className="relative w-full h-full flex items-center justify-end lg:justify-center overflow-visible select-none">
      <div
        ref={rigRef}
        role={isLiveInteractive ? 'button' : undefined}
        tabIndex={isLiveInteractive ? 0 : undefined}
        aria-pressed={isLiveInteractive ? isExpanded : undefined}
        aria-label={
          isLiveInteractive
            ? isExpanded
              ? 'Monograma LG desarmado, toca para ensamblar'
              : 'Monograma LG en relieve 2.5D, toca para desarmar capas'
            : undefined
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        style={{
          touchAction: 'pan-y',
          transformStyle: 'preserve-3d',
        }}
        className={`relative w-[clamp(248px,72vw,312px)] sm:w-[clamp(290px,46vw,340px)] lg:w-[356px] aspect-[740/640] -mr-7 sm:-mr-6 lg:mr-0 ${
          isLiveInteractive
            ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-orange focus-visible:rounded-3xl'
            : ''
        }`}
      >
        {/* Soft warm bounced light wash over the paper (no boxed border) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 scale-125"
          style={{
            background:
              'radial-gradient(ellipse at 64% 52%, rgba(250, 90, 0, 0.11) 0%, rgba(250, 90, 0, 0.03) 44%, transparent 72%)',
          }}
        />

        {/* Layer 0: Ghost die-cut silhouette printed onto the paper plane (z = 0) */}
        <div
          ref={ghostRef}
          aria-hidden="true"
          style={{
            opacity: staticPreview ? 0.2 : INITIAL_TRANSFORMS.ghostOpacity,
          }}
          className="pointer-events-none absolute inset-0"
        >
          <svg viewBox={LG_LOGO_VIEWBOX} fill="none" className="w-full h-full">
            <path
              d={LG_SVG_PATHS.lMonolith}
              stroke="#1E252E"
              strokeWidth="3.5"
              strokeDasharray="13 10"
              strokeLinecap="round"
            />
            <path
              d={LG_SVG_PATHS.gUpperArch}
              stroke="#FA5A00"
              strokeWidth="3.5"
              strokeDasharray="13 10"
              strokeLinecap="round"
            />
            <path
              d={LG_SVG_PATHS.gLowerHook}
              stroke="#FA5A00"
              strokeWidth="3.5"
              strokeDasharray="13 10"
              strokeLinecap="round"
            />
            <circle
              cx={LG_CROSSHAIR_SPEC.cx}
              cy={LG_CROSSHAIR_SPEC.cy}
              r={LG_CROSSHAIR_SPEC.rOuter}
              stroke="#8C95A2"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />
          </svg>
        </div>

        {/* Layer 0.5: GPU-only dynamic cast shadow onto the paper */}
        <div
          ref={shadowRef}
          aria-hidden="true"
          style={{
            opacity: INITIAL_TRANSFORMS.shadow.opacity,
            transform: `translate3d(${INITIAL_TRANSFORMS.shadow.tx}px, ${INITIAL_TRANSFORMS.shadow.ty}px, 1px) scale(${INITIAL_TRANSFORMS.shadow.scale})`,
          }}
          className="pointer-events-none absolute inset-0 blur-[10px] will-change-transform"
        >
          <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full">
            <path d={LG_SVG_PATHS.lMonolith} fill="#1E252E" />
            <path d={LG_SVG_PATHS.gUpperArch} fill="#1E252E" />
            <path d={LG_SVG_PATHS.gLowerHook} fill="#1E252E" />
          </svg>
        </div>

        {/* Layer 1: L Monolith with physical extruded thickness */}
        <div
          ref={layerLRef}
          style={{
            transform: `translate3d(${INITIAL_TRANSFORMS.layers['letter-l'].tx}px, ${INITIAL_TRANSFORMS.layers['letter-l'].ty}px, ${INITIAL_TRANSFORMS.layers['letter-l'].tz}px) rotate(${INITIAL_TRANSFORMS.layers['letter-l'].rotZ}deg) scale(${INITIAL_TRANSFORMS.layers['letter-l'].scale})`,
          }}
          className="pointer-events-none absolute inset-0 will-change-transform"
        >
          <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id={gradLId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2E3845" />
                <stop offset="55%" stopColor="#1D242D" />
                <stop offset="100%" stopColor="#161C23" />
              </linearGradient>
            </defs>
            <path d={LG_SVG_PATHS.lMonolith} transform="translate(8 11)" fill="#0F141A" />
            <path d={LG_SVG_PATHS.lMonolith} transform="translate(4 5.5)" fill="#171E26" />
            <path
              d={LG_SVG_PATHS.lMonolith}
              fill={`url(#${gradLId})`}
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Layer 2: G Orange Vinyl Block with physical extruded thickness */}
        <div
          ref={layerGRef}
          style={{
            transform: `translate3d(${INITIAL_TRANSFORMS.layers['letter-g'].tx}px, ${INITIAL_TRANSFORMS.layers['letter-g'].ty}px, ${INITIAL_TRANSFORMS.layers['letter-g'].tz}px) rotate(${INITIAL_TRANSFORMS.layers['letter-g'].rotZ}deg) scale(${INITIAL_TRANSFORMS.layers['letter-g'].scale})`,
          }}
          className="pointer-events-none absolute inset-0 will-change-transform"
        >
          <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id={gradGId} x1="12%" y1="0%" x2="88%" y2="100%">
                <stop offset="0%" stopColor="#FF7B33" />
                <stop offset="52%" stopColor="#FA5A00" />
                <stop offset="100%" stopColor="#DC4A00" />
              </linearGradient>
            </defs>
            <g transform="translate(9 12)" fill="#9E3300">
              <path d={LG_SVG_PATHS.gUpperArch} />
              <path d={LG_SVG_PATHS.gLowerHook} />
            </g>
            <g transform="translate(4.5 6)" fill="#C74200">
              <path d={LG_SVG_PATHS.gUpperArch} />
              <path d={LG_SVG_PATHS.gLowerHook} />
            </g>
            <path
              d={LG_SVG_PATHS.gUpperArch}
              fill={`url(#${gradGId})`}
              stroke="rgba(255,235,220,0.26)"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d={LG_SVG_PATHS.gLowerHook}
              fill={`url(#${gradGId})`}
              stroke="rgba(255,235,220,0.26)"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Layer 3: Curled Vinyl Peel Corner */}
        <div
          ref={layerPeelRef}
          style={{
            transform: `translate3d(${INITIAL_TRANSFORMS.layers['peel-flap'].tx}px, ${INITIAL_TRANSFORMS.layers['peel-flap'].ty}px, ${INITIAL_TRANSFORMS.layers['peel-flap'].tz}px) rotate(${INITIAL_TRANSFORMS.layers['peel-flap'].rotZ}deg) scale(${INITIAL_TRANSFORMS.layers['peel-flap'].scale})`,
          }}
          className="pointer-events-none absolute inset-0 will-change-transform"
        >
          <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id={gradPeelId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="68%" stopColor="#F5F7FA" />
                <stop offset="100%" stopColor="#D8DFE8" />
              </linearGradient>
            </defs>
            <path d={LG_SVG_PATHS.peelShadow} fill="rgba(30, 37, 46, 0.22)" />
            <path d={LG_SVG_PATHS.peelFlap} transform="translate(2.5 3.5)" fill="#C8D0DC" />
            <path d={LG_SVG_PATHS.peelFlap} fill={`url(#${gradPeelId})`} />
          </svg>
        </div>

        {/* Layer 4: Registration Crosshair Target */}
        <div
          ref={layerTargetRef}
          style={{
            transform: `translate3d(${INITIAL_TRANSFORMS.layers['reg-target'].tx}px, ${INITIAL_TRANSFORMS.layers['reg-target'].ty}px, ${INITIAL_TRANSFORMS.layers['reg-target'].tz}px) rotate(${INITIAL_TRANSFORMS.layers['reg-target'].rotZ}deg) scale(${INITIAL_TRANSFORMS.layers['reg-target'].scale})`,
          }}
          className="pointer-events-none absolute inset-0 will-change-transform"
        >
          <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full" aria-hidden="true">
            <g transform="translate(4 5)" opacity="0.2">
              <circle
                cx={LG_CROSSHAIR_SPEC.cx}
                cy={LG_CROSSHAIR_SPEC.cy}
                r={LG_CROSSHAIR_SPEC.rOuter}
                fill="none"
                stroke="#1E252E"
                strokeWidth="6.5"
              />
              <line
                x1={LG_CROSSHAIR_SPEC.cx}
                y1={LG_CROSSHAIR_SPEC.cy - LG_CROSSHAIR_SPEC.arm}
                x2={LG_CROSSHAIR_SPEC.cx}
                y2={LG_CROSSHAIR_SPEC.cy + LG_CROSSHAIR_SPEC.arm}
                stroke="#1E252E"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <line
                x1={LG_CROSSHAIR_SPEC.cx - LG_CROSSHAIR_SPEC.arm}
                y1={LG_CROSSHAIR_SPEC.cy}
                x2={LG_CROSSHAIR_SPEC.cx + LG_CROSSHAIR_SPEC.arm}
                y2={LG_CROSSHAIR_SPEC.cy}
                stroke="#1E252E"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
            </g>
            <g>
              <circle
                cx={LG_CROSSHAIR_SPEC.cx}
                cy={LG_CROSSHAIR_SPEC.cy}
                r={LG_CROSSHAIR_SPEC.rOuter}
                fill="none"
                stroke="#1E252E"
                strokeWidth="6.5"
              />
              <line
                x1={LG_CROSSHAIR_SPEC.cx}
                y1={LG_CROSSHAIR_SPEC.cy - LG_CROSSHAIR_SPEC.arm}
                x2={LG_CROSSHAIR_SPEC.cx}
                y2={LG_CROSSHAIR_SPEC.cy + LG_CROSSHAIR_SPEC.arm}
                stroke="#1E252E"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <line
                x1={LG_CROSSHAIR_SPEC.cx - LG_CROSSHAIR_SPEC.arm}
                y1={LG_CROSSHAIR_SPEC.cy}
                x2={LG_CROSSHAIR_SPEC.cx + LG_CROSSHAIR_SPEC.arm}
                y2={LG_CROSSHAIR_SPEC.cy}
                stroke="#1E252E"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <circle
                cx={LG_CROSSHAIR_SPEC.cx}
                cy={LG_CROSSHAIR_SPEC.cy}
                r={LG_CROSSHAIR_SPEC.rDot}
                fill="#FA5A00"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
