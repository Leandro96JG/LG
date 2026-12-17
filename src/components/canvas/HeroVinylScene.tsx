'use client';

import { Hand, Layers, Magnet, Minimize2, RotateCcw } from 'lucide-react';
import dynamic from 'next/dynamic';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { HeroMobileSpecimen } from '@/components/canvas/HeroMobileSpecimen';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useWebGLSupport } from '@/hooks/useWebGLSupport';
import type { SculpturePieceId } from '@/lib/heroSculptureMath';

const HeroLogo3DCanvas = dynamic(
  () => import('@/components/canvas/HeroLogo3DCanvas').then((m) => m.HeroLogo3DCanvas),
  { ssr: false },
);

export interface HeroDesktopBackdropProps {
  readyToAnimate?: boolean;
  sectionRef?: RefObject<HTMLElement | null>;
  onSupportChange?: (supported: boolean) => void;
  onCanvasReadyChange?: (ready: boolean) => void;
}

export interface HeroVinylSceneProps {
  sectionRef?: RefObject<HTMLElement | null>;
  staticPreview?: boolean;
  readyToAnimate?: boolean;
}

const PIECE_NAMES: Record<SculpturePieceId, string> = {
  'letter-l': 'Monolito L',
  'letter-g': 'Bloque G',
  'peel-flap': 'Esquina Peel',
  'reg-target': 'Mira ⌖',
};

function ToolbarTooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full right-0 mb-2.5 px-2.5 py-1.5 rounded-lg bg-ink text-paper font-mono text-[10px] tracking-[0.06em] whitespace-nowrap shadow-md opacity-0 translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 z-30"
    >
      {label}
    </span>
  );
}

/**
 * Full-bleed desktop 3D LG sculpture layer rendered behind Hero editorial copy,
 * paired with an icon-only floating studio toolbar whose descriptions appear on hover/focus.
 */
export function HeroDesktopBackdrop({
  readyToAnimate = true,
  sectionRef,
  onSupportChange,
  onCanvasReadyChange,
}: HeroDesktopBackdropProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [isDesktopInteractive, setIsDesktopInteractive] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [autoReturn, setAutoReturn] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [cursorMode, setCursorMode] = useState<'default' | 'drag' | 'grabbing'>('default');
  const [activePiece, setActivePiece] = useState<SculpturePieceId | null>(null);

  const reducedMotion = useReducedMotion();
  const webglSupported = useWebGLSupport();
  const show3D = isDesktopInteractive && !reducedMotion && webglSupported === true;

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px) and (pointer: fine)');
    const sync = () => {
      const next = media.matches;
      setIsDesktopInteractive(next);
      if (!next) {
        setCanvasReady(false);
        onCanvasReadyChange?.(false);
      }
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [onCanvasReadyChange]);

  useEffect(() => {
    onSupportChange?.(show3D);
  }, [onSupportChange, show3D]);

  useEffect(() => {
    const el = sectionRef?.current ?? backdropRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [sectionRef]);

  if (!show3D) {
    return null;
  }

  const handleToggleExplode = () => {
    setExploded((prev) => {
      const next = !prev;
      if (!next) {
        setResetSignal((n) => n + 1);
      }
      return next;
    });
  };

  const handleToggleAutoReturn = () => {
    setAutoReturn((prev) => !prev);
  };

  const handleRegroup = () => {
    setExploded(false);
    setResetSignal((n) => n + 1);
  };

  const handTooltip = activePiece
    ? `${PIECE_NAMES[activePiece]} · Arrastra por toda la sección`
    : 'Arrastra y suelta piezas por toda la sección · Scroll desarma';

  return (
    <>
      <div
        ref={backdropRef}
        data-cursor={cursorMode === 'default' ? undefined : cursorMode}
        className={`hidden lg:block absolute inset-0 z-0 select-none transition-opacity duration-300 ${
          canvasReady && readyToAnimate ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {readyToAnimate && (
          <HeroLogo3DCanvas
            inView={inView}
            exploded={exploded}
            autoReturn={autoReturn}
            resetSignal={resetSignal}
            sectionRef={sectionRef}
            onCursorChange={setCursorMode}
            onActivePieceChange={setActivePiece}
            onReady={() => {
              setCanvasReady(true);
              onCanvasReadyChange?.(true);
            }}
          />
        )}
      </div>

      {/* Icon-only studio toolbar (hover/focus reveals action tooltip) */}
      {readyToAnimate && (
        <div
          aria-label="Controles de escultura 3D"
          className="hidden lg:flex items-center gap-1 p-1.5 rounded-full bg-vinyl/90 backdrop-blur-xs border border-diecut shadow-xs absolute bottom-12 right-12 xl:right-16 z-20 pointer-events-auto"
        >
          <div className="relative group">
            <button
              type="button"
              aria-label={handTooltip}
              data-cursor="pointer"
              className="w-8 h-8 rounded-full flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-paper-pressed transition-colors focus-visible:outline-2 focus-visible:outline-orange"
            >
              <Hand className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <ToolbarTooltip label={handTooltip} />
          </div>

          <span className="w-px h-4 bg-diecut mx-0.5" aria-hidden="true" />

          <div className="relative group">
            <button
              type="button"
              onClick={handleToggleExplode}
              aria-pressed={exploded}
              aria-label={exploded ? 'Ensamblar logo LG' : 'Desarmar piezas en 3D'}
              data-cursor="pointer"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-orange ${
                exploded
                  ? 'bg-orange text-vinyl hover:bg-orange-hover'
                  : 'text-ink hover:bg-paper-pressed'
              }`}
            >
              {exploded ? (
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            <ToolbarTooltip
              label={exploded ? 'Ensamblar logo LG' : 'Desarmar piezas en 3D'}
            />
          </div>

          <div className="relative group">
            <button
              type="button"
              onClick={handleToggleAutoReturn}
              aria-pressed={autoReturn}
              aria-label={
                autoReturn
                  ? 'Imán activo: las piezas vuelven solas'
                  : 'Modo sueltas: las piezas quedan detrás del contenido'
              }
              data-cursor="pointer"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-orange ${
                autoReturn
                  ? 'bg-ink text-paper hover:bg-ink/90'
                  : 'text-ink-secondary hover:text-ink hover:bg-paper-pressed'
              }`}
            >
              <Magnet className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <ToolbarTooltip
              label={
                autoReturn
                  ? 'Imán activo: vuelven solas (clic para dejarlas sueltas)'
                  : 'Modo sueltas: quedan detrás del texto (clic para activar imán)'
              }
            />
          </div>

          <div className="relative group">
            <button
              type="button"
              onClick={handleRegroup}
              aria-label="Reagrupar todas las piezas"
              data-cursor="pointer"
              className="w-8 h-8 rounded-full flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-paper-pressed transition-colors focus-visible:outline-2 focus-visible:outline-orange"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <ToolbarTooltip label="Reagrupar todas las piezas" />
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Mobile / touch-tablet / fallback 2.5D interactive specimen stage.
 */
export function HeroVinylScene({
  sectionRef,
  staticPreview = false,
  readyToAnimate = true,
}: HeroVinylSceneProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="relative w-full h-[clamp(210px,33svh,288px)] sm:h-[clamp(250px,36svh,326px)] lg:h-[460px] select-none overflow-visible">
      <HeroMobileSpecimen
        interactive={!reducedMotion && !staticPreview}
        staticPreview={staticPreview}
        readyToAnimate={readyToAnimate}
        sectionRef={sectionRef}
      />
    </div>
  );
}
