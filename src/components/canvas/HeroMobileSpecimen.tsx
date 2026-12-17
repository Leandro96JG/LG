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
import { CmykProofBar } from '@/components/brand/RegistrationMark';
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
  sectionRef?: RefObject<HTMLElement | null>;
}

export function HeroMobileSpecimen({
  interactive = true,
  staticPreview = false,
  sectionRef,
}: HeroMobileSpecimenProps) {
  const reducedMotion = useReducedMotion();
  const isLiveInteractive = interactive && !staticPreview && !reducedMotion;

  const [isExpanded, setIsExpanded] = useState(false);
  const uid = useId().replace(/:/g, '');

  const cardRef = useRef<HTMLDivElement>(null);
  const layerLRef = useRef<HTMLDivElement>(null);
  const layerGRef = useRef<HTMLDivElement>(null);
  const layerPeelRef = useRef<HTMLDivElement>(null);
  const layerTargetRef = useRef<HTMLDivElement>(null);

  const scrollProgressRef = useRef(0);
  const tiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isExpandedRef = useRef(isExpanded);
  const rafIdRef = useRef(0);

  const swipeStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);

  const applyTransforms = useCallback(() => {
    rafIdRef.current = 0;
    const transforms = computeMobileLayerTransforms(
      scrollProgressRef.current,
      tiltRef.current.x,
      tiltRef.current.y,
      isExpandedRef.current,
    );

    if (cardRef.current) {
      cardRef.current.style.transform = `perspective(920px) rotateX(${transforms.cardRotX}deg) rotateY(${transforms.cardRotY}deg)`;
    }

    const applyLayer = (el: HTMLDivElement | null, id: SculpturePieceId) => {
      if (!el) return;
      const t = transforms.layers[id];
      el.style.transform = `translate3d(${t.tx}px, ${t.ty}px, ${t.tz}px) rotate(${t.rotZ}deg) scale(${t.scale})`;
    };

    applyLayer(layerLRef.current, 'letter-l');
    applyLayer(layerGRef.current, 'letter-g');
    applyLayer(layerPeelRef.current, 'peel-flap');
    applyLayer(layerTargetRef.current, 'reg-target');
  }, []);

  const scheduleTransform = useCallback(() => {
    if (reducedMotion || staticPreview || rafIdRef.current !== 0) return;
    rafIdRef.current = window.requestAnimationFrame(applyTransforms);
  }, [applyTransforms, reducedMotion, staticPreview]);

  useEffect(() => {
    isExpandedRef.current = isExpanded;
    if (reducedMotion || staticPreview) return;
    applyTransforms();
  }, [applyTransforms, isExpanded, reducedMotion, staticPreview]);

  // Passive native scroll parallax (zero React re-renders, pan-y untouched)
  useEffect(() => {
    if (!isLiveInteractive) return;

    const onScroll = () => {
      const sectionEl = sectionRef?.current;
      if (sectionEl) {
        const rect = sectionEl.getBoundingClientRect();
        const span = Math.max(window.innerHeight * 0.65, rect.height * 0.7);
        scrollProgressRef.current = clampNumber(-rect.top / span, 0, 1);
      } else {
        scrollProgressRef.current = clampNumber(
          window.scrollY / Math.max(1, window.innerHeight * 0.7),
          0,
          1,
        );
      }
      scheduleTransform();
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, [isLiveInteractive, scheduleTransform, sectionRef]);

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
      tiltRef.current.x = clampNumber(dx / 95, -1, 1);
      tiltRef.current.y = clampNumber(-dy / 160, -0.5, 0.5);
      scheduleTransform();
    }
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isLiveInteractive) return;
    const start = swipeStartRef.current;
    swipeStartRef.current = null;

    tiltRef.current = { x: 0, y: 0 };
    scheduleTransform();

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
    <div className="relative w-full h-full flex items-center justify-center">
      <div
        ref={cardRef}
        role={isLiveInteractive ? 'button' : undefined}
        tabIndex={isLiveInteractive ? 0 : undefined}
        aria-pressed={isLiveInteractive ? isExpanded : undefined}
        aria-label={
          isLiveInteractive
            ? isExpanded
              ? 'Vista desarmada del logo LG, toca para ensamblar'
              : 'Escultura 2.5D del logo LG, toca para desarmar capas'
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
          transition:
            'transform 420ms cubic-bezier(0.22, 1.25, 0.36, 1), border-color 220ms ease',
        }}
        className={`relative w-full h-full max-w-[440px] rounded-[24px] border bg-vinyl/95 shadow-sticker-lift overflow-hidden flex flex-col justify-between px-4 py-3 sm:px-5 sm:py-4 select-none ${
          isExpanded ? 'border-orange/55' : 'border-diecut'
        } ${isLiveInteractive ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-orange' : ''}`}
      >
        {/* Subtle 24px drafting micro-grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundSize: '24px 24px',
            backgroundImage:
              'linear-gradient(to right, rgba(30,37,46,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,37,46,0.035) 1px, transparent 1px)',
          }}
        />

        {/* Ambient depth glow behind LG monogram */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
            isExpanded ? 'opacity-100' : 'opacity-55'
          }`}
          style={{
            background:
              'radial-gradient(circle at 54% 52%, rgba(250, 90, 0, 0.16) 0%, rgba(30, 37, 46, 0.03) 48%, transparent 72%)',
          }}
        />

        {/* Top specimen strip */}
        <div className="relative z-10 flex items-center justify-between font-mono text-[9.5px] sm:text-[10px] tracking-[0.14em] text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                isExpanded ? 'bg-orange' : 'bg-ink'
              }`}
              aria-hidden="true"
            />
            <span>PLIEGO // LG-01</span>
          </span>
          <CmykProofBar />
        </div>

        {/* Multi-layer 2.5D LG Monogram */}
        <div
          className="relative z-10 flex-1 min-h-0 flex items-center justify-center py-1"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Subtle calibration ring behind layers */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute w-[142px] h-[142px] sm:w-[176px] sm:h-[176px] rounded-full border border-dashed transition-all duration-500 ${
              isExpanded
                ? 'border-orange/45 scale-110'
                : 'border-guide/35 scale-100'
            }`}
          />

          <div
            className="relative w-[158px] h-[136px] sm:w-[200px] sm:h-[172px]"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Layer 1: L Monolith */}
            <div
              ref={layerLRef}
              style={{
                transition: 'transform 520ms cubic-bezier(0.22, 1.24, 0.36, 1)',
                filter: 'drop-shadow(0 8px 14px rgba(30, 37, 46, 0.16))',
              }}
              className="absolute inset-0 will-change-transform"
            >
              <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full" aria-hidden="true">
                <defs>
                  <linearGradient id={gradLId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2D3642" />
                    <stop offset="100%" stopColor="#1B2129" />
                  </linearGradient>
                </defs>
                <path d={LG_SVG_PATHS.lMonolith} fill={`url(#${gradLId})`} />
              </svg>
            </div>

            {/* Layer 2: G Orange Vinyl Block */}
            <div
              ref={layerGRef}
              style={{
                transition: 'transform 540ms cubic-bezier(0.22, 1.24, 0.36, 1)',
                filter: 'drop-shadow(0 10px 18px rgba(250, 90, 0, 0.22))',
              }}
              className="absolute inset-0 will-change-transform"
            >
              <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full" aria-hidden="true">
                <defs>
                  <linearGradient id={gradGId} x1="15%" y1="0%" x2="85%" y2="100%">
                    <stop offset="0%" stopColor="#FF7124" />
                    <stop offset="55%" stopColor="#FA5A00" />
                    <stop offset="100%" stopColor="#DC4A00" />
                  </linearGradient>
                </defs>
                <path d={LG_SVG_PATHS.gUpperArch} fill={`url(#${gradGId})`} />
                <path d={LG_SVG_PATHS.gLowerHook} fill={`url(#${gradGId})`} />
              </svg>
            </div>

            {/* Layer 3: Curled Vinyl Peel Corner */}
            <div
              ref={layerPeelRef}
              style={{
                transition: 'transform 560ms cubic-bezier(0.22, 1.26, 0.36, 1)',
                filter: 'drop-shadow(-2px 5px 8px rgba(30, 37, 46, 0.22))',
              }}
              className="absolute inset-0 will-change-transform"
            >
              <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full" aria-hidden="true">
                <defs>
                  <linearGradient id={gradPeelId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="72%" stopColor="#F2F4F7" />
                    <stop offset="100%" stopColor="#D7DDE5" />
                  </linearGradient>
                </defs>
                <path d={LG_SVG_PATHS.peelShadow} fill="rgba(30, 37, 46, 0.14)" />
                <path d={LG_SVG_PATHS.peelFlap} fill={`url(#${gradPeelId})`} />
              </svg>
            </div>

            {/* Layer 4: Registration Crosshair Target */}
            <div
              ref={layerTargetRef}
              style={{
                transition: 'transform 560ms cubic-bezier(0.22, 1.26, 0.36, 1)',
              }}
              className="absolute inset-0 will-change-transform"
            >
              <svg viewBox={LG_LOGO_VIEWBOX} className="w-full h-full" aria-hidden="true">
                <g>
                  <circle
                    cx={LG_CROSSHAIR_SPEC.cx}
                    cy={LG_CROSSHAIR_SPEC.cy}
                    r={LG_CROSSHAIR_SPEC.rOuter}
                    fill="none"
                    stroke="#1E252E"
                    strokeWidth="6"
                  />
                  <line
                    x1={LG_CROSSHAIR_SPEC.cx}
                    y1={LG_CROSSHAIR_SPEC.cy - LG_CROSSHAIR_SPEC.arm}
                    x2={LG_CROSSHAIR_SPEC.cx}
                    y2={LG_CROSSHAIR_SPEC.cy + LG_CROSSHAIR_SPEC.arm}
                    stroke="#1E252E"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <line
                    x1={LG_CROSSHAIR_SPEC.cx - LG_CROSSHAIR_SPEC.arm}
                    y1={LG_CROSSHAIR_SPEC.cy}
                    x2={LG_CROSSHAIR_SPEC.cx + LG_CROSSHAIR_SPEC.arm}
                    y2={LG_CROSSHAIR_SPEC.cy}
                    stroke="#1E252E"
                    strokeWidth="6"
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

        {/* Bottom interactive cue strip */}
        {!staticPreview && (
          <div className="relative z-10 flex items-center justify-between border-t border-dashed border-diecut pt-2 font-mono text-[9.5px] sm:text-[10px] tracking-[0.13em] text-ink-secondary">
            <span>
              {reducedMotion
                ? 'TROQUEL LG // 0.1MM'
                : isExpanded
                  ? 'DESPIECE 2.5D · TOCA PARA UNIR'
                  : 'TOCA PARA DESARMAR · DESLIZA'}
            </span>
            {!reducedMotion && (
              <span
                className={`px-2 py-0.5 rounded-full border text-[9px] font-medium transition-colors ${
                  isExpanded
                    ? 'bg-orange text-vinyl border-orange'
                    : 'bg-paper-pressed text-ink border-diecut'
                }`}
              >
                {isExpanded ? 'UNIR' : 'DESARMAR'}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
