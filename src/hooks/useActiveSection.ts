'use client';

import { useEffect, useState } from 'react';

export type SectionId = 'hero' | 'proyectos' | 'proceso' | 'sobre-mi';

export interface ActiveSectionState {
  activeSectionId: SectionId;
  sectionIndex: string;
  sectionLabel: string;
  isDarkTheme: boolean;
  isTopDark: boolean;
  isBottomDark: boolean;
}

interface SectionMeta {
  id: SectionId;
  index: string;
  label: string;
  isDark: boolean;
}

const SECTION_ORDER: SectionMeta[] = [
  { id: 'hero', index: '01', label: 'HERO', isDark: false },
  { id: 'proyectos', index: '02', label: 'PROYECTOS', isDark: false },
  { id: 'proceso', index: '03', label: 'PROCESO', isDark: true },
  { id: 'sobre-mi', index: '04', label: 'CONTACTO', isDark: false },
];

export function useActiveSection(): ActiveSectionState {
  const [state, setState] = useState<ActiveSectionState>({
    activeSectionId: 'hero',
    sectionIndex: '01',
    sectionLabel: 'HERO',
    isDarkTheme: false,
    isTopDark: false,
    isBottomDark: false,
  });

  useEffect(() => {
    let rafId = 0;

    const computeState = () => {
      const probeY = window.innerHeight * 0.45;
      const topProbeY = 34;
      const bottomProbeY = window.innerHeight - 34;

      let current = SECTION_ORDER[0]!;
      for (const meta of SECTION_ORDER) {
        const el = document.getElementById(meta.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY * 0.4) {
          current = meta;
        }
      }

      const darkSection = document.getElementById('proceso');
      const darkRect = darkSection?.getBoundingClientRect();
      const isTopDark = Boolean(darkRect && darkRect.top <= topProbeY && darkRect.bottom >= topProbeY);
      const isBottomDark = Boolean(
        darkRect && darkRect.top <= bottomProbeY && darkRect.bottom >= bottomProbeY,
      );

      setState((prev) => {
        if (
          prev.activeSectionId === current.id &&
          prev.isDarkTheme === current.isDark &&
          prev.isTopDark === isTopDark &&
          prev.isBottomDark === isBottomDark
        ) {
          return prev;
        }
        return {
          activeSectionId: current.id,
          sectionIndex: current.index,
          sectionLabel: current.label,
          isDarkTheme: current.isDark,
          isTopDark,
          isBottomDark,
        };
      });
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        computeState();
      });
    };

    computeState();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return state;
}
