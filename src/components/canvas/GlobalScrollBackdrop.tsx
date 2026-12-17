'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface GlobalScrollBackdropProps {
  isDarkTheme: boolean;
}

/**
 * Full-page fixed vector backdrop driven smoothly by real scroll progress (0..1).
 * Draws continuous architectural cut paths, traveling orange registration node,
 * and parallax drafting reticles on desktop; uses lightweight GPU-composited motion on mobile.
 */
export function GlobalScrollBackdrop({ isDarkTheme }: GlobalScrollBackdropProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mainPathRef = useRef<SVGPathElement>(null);
  const accentPathRef = useRef<SVGPathElement>(null);
  const travelNodeRef = useRef<SVGGElement>(null);
  const reticleLeftRef = useRef<SVGGElement>(null);
  const reticleRightRef = useRef<SVGGElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const mainPath = mainPathRef.current;
    const accentPath = accentPathRef.current;
    const travelNode = travelNodeRef.current;
    if (!wrapper || !mainPath || !accentPath) return;

    const desktopQuery = window.matchMedia('(min-width: 768px) and (pointer: fine)');
    let cleanupMode: (() => void) | undefined;

    const setupMode = () => {
      cleanupMode?.();
      cleanupMode = undefined;

      wrapper.style.transform = '';
      mainPath.style.strokeDasharray = '';
      mainPath.style.strokeDashoffset = '';
      accentPath.style.strokeDasharray = '';
      accentPath.style.strokeDashoffset = '';
      if (travelNode) {
        travelNode.style.display = '';
      }

      if (reducedMotion) {
        if (travelNode) {
          const mainLen = mainPath.getTotalLength();
          const pt = mainPath.getPointAtLength(mainLen);
          travelNode.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
        }
        return;
      }

      if (!desktopQuery.matches) {
        // Mobile / touch fast path: zero getPointAtLength() and zero SVG strokeDashoffset repaints.
        // Uses pure GPU-composited translate3d on the SVG wrapper so mobile scrolling stays locked at 60/120fps.
        if (travelNode) {
          travelNode.style.display = 'none';
        }
        if (reticleLeftRef.current) {
          reticleLeftRef.current.setAttribute('transform', 'translate(96 220)');
        }
        if (reticleRightRef.current) {
          reticleRightRef.current.setAttribute('transform', 'translate(1344 690)');
        }

        let rafId = 0;
        let lastDy = -999;

        const updateMobileTransform = () => {
          rafId = 0;
          const doc = document.documentElement;
          const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
          const clamped = Math.max(0, Math.min(1, window.scrollY / maxScroll));
          const dy = Number((clamped * -28).toFixed(1));
          if (Math.abs(dy - lastDy) < 0.3) return;
          lastDy = dy;
          wrapper.style.transform = `translate3d(0, ${dy}px, 0) scale(1.04)`;
        };

        const onMobileScroll = () => {
          if (rafId !== 0) return;
          rafId = window.requestAnimationFrame(updateMobileTransform);
        };

        updateMobileTransform();
        window.addEventListener('scroll', onMobileScroll, { passive: true });
        window.addEventListener('resize', onMobileScroll, { passive: true });

        cleanupMode = () => {
          if (rafId !== 0) window.cancelAnimationFrame(rafId);
          window.removeEventListener('scroll', onMobileScroll);
          window.removeEventListener('resize', onMobileScroll);
          wrapper.style.transform = '';
        };
        return;
      }

      // Desktop high-precision SVG draw + traveling orange registration node
      const mainLen = mainPath.getTotalLength();
      const accentLen = accentPath.getTotalLength();

      mainPath.style.strokeDasharray = `${mainLen}`;
      accentPath.style.strokeDasharray = `${accentLen}`;

      const applyProgress = (p: number) => {
        const clamped = Math.max(0, Math.min(1, p));
        // Keep ~18% visible in Hero and draw progressively to 100% by page bottom
        const mainDrawRatio = 0.18 + clamped * 0.82;
        const accentDrawRatio = 0.14 + clamped * 0.86;

        mainPath.style.strokeDashoffset = `${(mainLen * (1 - mainDrawRatio)).toFixed(2)}`;
        accentPath.style.strokeDashoffset = `${(accentLen * (1 - accentDrawRatio)).toFixed(2)}`;

        if (travelNode) {
          const pt = mainPath.getPointAtLength(mainLen * mainDrawRatio);
          travelNode.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
        }

        if (reticleLeftRef.current) {
          const rot = (clamped * 180).toFixed(2);
          const dy = (clamped * -45).toFixed(1);
          reticleLeftRef.current.setAttribute(
            'transform',
            `translate(96 ${(220 + Number(dy)).toFixed(1)}) rotate(${rot})`,
          );
        }

        if (reticleRightRef.current) {
          const rot = (-clamped * 220).toFixed(2);
          const dy = (clamped * 45).toFixed(1);
          reticleRightRef.current.setAttribute(
            'transform',
            `translate(1344 ${(690 + Number(dy)).toFixed(1)}) rotate(${rot})`,
          );
        }
      };

      let rafId = 0;
      const updateFromScroll = () => {
        rafId = 0;
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        applyProgress(window.scrollY / maxScroll);
      };

      const onScroll = () => {
        if (rafId !== 0) return;
        rafId = window.requestAnimationFrame(updateFromScroll);
      };

      updateFromScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });

      cleanupMode = () => {
        if (rafId !== 0) window.cancelAnimationFrame(rafId);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      };
    };

    setupMode();
    desktopQuery.addEventListener('change', setupMode);

    return () => {
      desktopQuery.removeEventListener('change', setupMode);
      cleanupMode?.();
    };
  }, [reducedMotion]);

  const baseStroke = isDarkTheme ? '#F7F7F5' : '#1E252E';
  const baseOpacity = isDarkTheme ? 0.14 : 0.11;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      <div
        ref={wrapperRef}
        className="w-full h-full opacity-55 md:opacity-100 transition-opacity duration-300 will-change-transform md:will-change-auto"
      >
        <svg
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
        >
        {/* Continuous architectural S-curve traveling through the entire viewport */}
        <path
          ref={mainPathRef}
          d="M 110 -30 C 110 190 540 160 660 320 C 790 490 1240 330 1290 540 C 1340 740 840 730 740 820 C 660 890 420 910 180 940"
          stroke={baseStroke}
          strokeOpacity={baseOpacity}
          strokeWidth="1.4"
          className="transition-[stroke,stroke-opacity] duration-500"
        />

        {/* Secondary counter-weaving surgical orange curve */}
        <path
          ref={accentPathRef}
          d="M 1360 110 C 1080 140 960 280 760 260 C 520 235 280 430 160 560 C 60 670 360 800 980 860"
          stroke="#FA5A00"
          strokeOpacity={isDarkTheme ? 0.34 : 0.24}
          strokeWidth="1.3"
          strokeDasharray="1 0"
          className="transition-[stroke-opacity] duration-500"
        />

        {/* Left & right parallax geometric reticles */}
        <g ref={reticleLeftRef} transform="translate(96 220)">
          <circle
            cx="0"
            cy="0"
            r="28"
            stroke={baseStroke}
            strokeOpacity={baseOpacity * 1.4}
            strokeWidth="1"
            strokeDasharray="5 5"
          />
          <line x1="-38" y1="0" x2="38" y2="0" stroke={baseStroke} strokeOpacity={baseOpacity} strokeWidth="1" />
          <line x1="0" y1="-38" x2="0" y2="38" stroke={baseStroke} strokeOpacity={baseOpacity} strokeWidth="1" />
        </g>

        <g ref={reticleRightRef} transform="translate(1344 690)">
          <circle
            cx="0"
            cy="0"
            r="34"
            stroke="#FA5A00"
            strokeOpacity={isDarkTheme ? 0.32 : 0.24}
            strokeWidth="1.1"
            strokeDasharray="4 8"
          />
          <circle cx="0" cy="0" r="6" stroke="#FA5A00" strokeOpacity="0.45" strokeWidth="1.2" />
        </g>

        {/* Traveling registration cursor riding along the primary scroll path */}
        <g ref={travelNodeRef} transform="translate(110 80)">
          <circle cx="0" cy="0" r="9" fill="#FA5A00" fillOpacity="0.16" />
          <circle cx="0" cy="0" r="4" fill="#FA5A00" />
          <circle cx="0" cy="0" r="14" stroke="#FA5A00" strokeOpacity="0.35" strokeWidth="1" />
        </g>
        </svg>
      </div>
    </div>
  );
}
