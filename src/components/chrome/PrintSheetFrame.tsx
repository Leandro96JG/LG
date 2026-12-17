'use client';

import { useEffect, useRef } from 'react';
import { LGLogoMark } from '@/components/brand/LGLogoMark';
import { CmykProofBar, RegistrationMark } from '@/components/brand/RegistrationMark';
import { PORTFOLIO_DATA } from '@/data/portfolio';
import type { ActiveSectionState } from '@/hooks/useActiveSection';

interface PrintSheetFrameProps {
  sectionState: ActiveSectionState;
  introDone: boolean;
  onReplayIntro?: () => void;
  onScrollTop: () => void;
}

const RULER_TICKS = Array.from({ length: 29 }, (_, idx) => idx);

/**
 * 4-corner print sheet registration perimeter + slim right-edge millimeter ruler.
 * Replaces conventional top horizontal navbars for a genuine printmaker studio frame.
 */
export function PrintSheetFrame({
  sectionState,
  introDone,
  onReplayIntro,
  onScrollTop,
}: PrintSheetFrameProps) {
  const {
    activeSectionId,
    sectionIndex,
    sectionLabel,
    isDarkTheme,
    isTopDark,
    isBottomDark,
  } = sectionState;
  const isHeroSection = activeSectionId === 'hero';
  const crosshairRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lgQuery = window.matchMedia('(min-width: 1024px)');
    let rafId = 0;
    let listening = false;

    const updateCrosshair = () => {
      rafId = 0;
      const el = crosshairRef.current;
      if (!el) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      el.style.transform = `translate3d(0, calc(${(progress * 100).toFixed(2)} * (44vh - 28px) / 100), 0)`;
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateCrosshair);
    };

    const syncListener = () => {
      if (lgQuery.matches && !listening) {
        listening = true;
        updateCrosshair();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
      } else if (!lgQuery.matches && listening) {
        listening = false;
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    };

    syncListener();
    lgQuery.addEventListener('change', syncListener);

    return () => {
      lgQuery.removeEventListener('change', syncListener);
      if (listening) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const topStrong = isTopDark ? 'text-paper' : 'text-ink';
  const topPillBg = isTopDark
    ? 'bg-ink/95 md:bg-ink/75 border-paper/15 md:backdrop-blur-xs'
    : 'bg-paper/95 md:bg-paper/82 border-diecut/70 md:backdrop-blur-xs';
  const bottomMuted = isBottomDark ? 'text-paper/75' : 'text-guide';
  const bottomPillBg = isBottomDark
    ? 'bg-ink/95 md:bg-ink/70 md:backdrop-blur-xs'
    : 'bg-paper/95 md:bg-paper/75 md:backdrop-blur-xs';
  const tickColor = isDarkTheme ? 'bg-paper/25' : 'bg-ink/20';
  const tickMajor = isDarkTheme ? 'bg-paper/55' : 'bg-ink/45';
  const bottomCornerStroke = isBottomDark ? 'border-paper/30' : 'border-ink/25';

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none select-none"
      aria-label="Marco técnico del pliego"
    >
      {/* Top-left corner: lightweight availability indicator in mobile Hero; LG monogram + coordinate elsewhere */}
      <div className="fixed top-[max(1rem,env(safe-area-inset-top))] left-4 sm:top-5 sm:left-6 flex items-center gap-3 pointer-events-auto">
        <button
          type="button"
          onClick={onScrollTop}
          data-cursor="pointer"
          className={`group flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border transition-all duration-300 focus-visible:outline-2 focus-visible:outline-orange ${topPillBg} ${
            isHeroSection
              ? 'max-lg:opacity-0 max-lg:-translate-y-2 max-lg:pointer-events-none max-lg:invisible'
              : 'max-lg:opacity-100 max-lg:translate-y-0'
          }`}
          aria-label="Ir al inicio del portfolio"
        >
          <LGLogoMark
            inverted={isTopDark}
            className="w-7 h-7 sm:w-8 sm:h-8 transition-transform duration-300 group-hover:scale-105"
          />
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] transition-colors duration-300 ${topStrong}`}
          >
            <RegistrationMark className="w-3.5 h-3.5 text-orange" />
            <span>
              {sectionIndex} / {sectionLabel}
            </span>
          </span>
        </button>
      </div>

      <div
        aria-hidden={!isHeroSection}
        className={`lg:hidden fixed top-[max(1.125rem,calc(env(safe-area-inset-top)+0.25rem))] left-5 sm:left-6 pointer-events-none transition-all duration-300 ${
          isHeroSection ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 invisible'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] tracking-[0.14em] text-ink-secondary">
          <span className="w-1.5 h-1.5 rounded-full bg-orange animate-pulse" aria-hidden="true" />
          <span>{PORTFOLIO_DATA.profile.availability}</span>
        </span>
      </div>

      {/* Top-right corner: CMYK proof ticks + availability + optional Replay Peel (clears mobile Hero upper-right) */}
      <div className="fixed top-[max(1rem,env(safe-area-inset-top))] right-4 sm:top-5 sm:right-6 flex items-center gap-2.5 sm:gap-3 pointer-events-auto">
        {introDone && onReplayIntro && (
          <button
            type="button"
            onClick={onReplayIntro}
            data-cursor="peel"
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border font-mono text-[10px] tracking-[0.12em] uppercase transition-colors duration-200 ${
              isTopDark
                ? 'border-paper/20 text-paper/85 hover:border-orange hover:text-orange bg-ink/75'
                : 'border-diecut text-ink-secondary hover:border-orange hover:text-orange bg-paper/82'
            } md:backdrop-blur-xs`}
          >
            <span>REPETIR PEEL</span>
          </button>
        )}

        <div
          className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border transition-all duration-300 ${topPillBg} ${
            isHeroSection
              ? 'max-lg:opacity-0 max-lg:-translate-y-2 max-lg:pointer-events-none max-lg:invisible'
              : 'max-lg:opacity-100 max-lg:translate-y-0'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] tracking-[0.12em]">
            <span className="w-1.5 h-1.5 rounded-full bg-orange animate-pulse" aria-hidden="true" />
            <span className={`transition-colors duration-300 ${topStrong}`}>
              {PORTFOLIO_DATA.profile.availability}
            </span>
          </span>
          <span className="hidden sm:inline-flex">
            <CmykProofBar dark={isTopDark} />
          </span>
        </div>
      </div>

      {/* Right-edge slim millimeter ruler with sliding orange registration crosshair */}
      <div
        className="hidden lg:flex fixed right-3 top-1/2 -translate-y-1/2 h-[44vh] w-6 flex-col items-end justify-between py-2"
        aria-hidden="true"
      >
        <div className="relative h-full w-full flex flex-col justify-between items-end">
          {RULER_TICKS.map((tick) => {
            const isMajor = tick % 4 === 0;
            return (
              <span
                key={tick}
                className={`block h-px transition-colors duration-300 ${
                  isMajor ? `w-3 ${tickMajor}` : `w-1.5 ${tickColor}`
                }`}
              />
            );
          })}

          {/* Sliding registration mark driven directly on DOM for desktop only */}
          <div
            ref={crosshairRef}
            className="absolute right-3 top-0 transition-transform duration-150 ease-out will-change-transform"
            style={{
              transform: 'translate3d(0, 0px, 0)',
            }}
          >
            <RegistrationMark className="w-4 h-4 text-orange drop-shadow-xs" />
          </div>
        </div>
      </div>

      {/* Bottom-left & Bottom-right corner crop ticks + micro technical metadata */}
      <div
        className={`hidden sm:flex fixed bottom-5 left-14 items-center gap-2 px-2 py-0.5 rounded-md font-mono text-[10px] tracking-[0.14em] transition-colors duration-300 ${bottomMuted} ${bottomPillBg}`}
        aria-hidden="true"
      >
        <span className={`w-3 h-3 border-l border-b ${bottomCornerStroke}`} />
        <span>{PORTFOLIO_DATA.profile.coordinates}</span>
      </div>

      <div
        className={`hidden sm:flex fixed bottom-5 right-7 items-center gap-2 px-2 py-0.5 rounded-md font-mono text-[10px] tracking-[0.14em] transition-colors duration-300 ${bottomMuted} ${bottomPillBg}`}
        aria-hidden="true"
      >
        <span>300 DPI // PLIEGO {sectionIndex}</span>
        <span className={`w-3 h-3 border-r border-b ${bottomCornerStroke}`} />
      </div>
    </div>
  );
}
