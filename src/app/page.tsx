'use client';

import dynamic from 'next/dynamic';
import { useCallback, useRef, useState } from 'react';
import { LGLogoMark } from '@/components/brand/LGLogoMark';
import { CmykProofBar } from '@/components/brand/RegistrationMark';
import { GlobalScrollBackdrop } from '@/components/canvas/GlobalScrollBackdrop';
import { PrintSheetFrame } from '@/components/chrome/PrintSheetFrame';
import { useSmoothScroll } from '@/components/chrome/SmoothScrollProvider';
import { StickerDock } from '@/components/chrome/StickerDock';
import { StudioCursor } from '@/components/chrome/StudioCursor';
import { AboutContactSection } from '@/components/sections/AboutContactSection';
import { HeroSection } from '@/components/sections/HeroSection';
import { ProcessDarkSection } from '@/components/sections/ProcessDarkSection';
import { ProjectDetailSheet } from '@/components/sections/ProjectDetailSheet';
import { ProjectsSection } from '@/components/sections/ProjectsSection';
import { PORTFOLIO_DATA, type ProjectItem } from '@/data/portfolio';
import { useActiveSection } from '@/hooks/useActiveSection';

function IntroStaticCurtain() {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pantalla de entrada LG"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center select-none bg-paper print-grid-subtle"
    >
      {/* Subtle concentric drafting rings matching IntroPeelOverlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <div className="w-[344px] h-[344px] rounded-full border border-dashed border-ink/15" />
        <div className="absolute w-[448px] h-[448px] rounded-full border border-dashed border-orange/25" />
      </div>

      {/* Top-right bar only (left side intentionally left completely clean) */}
      <div className="absolute top-0 inset-x-0 z-20 mx-auto w-full max-w-5xl px-6 sm:px-10 pt-5 flex items-center justify-end pointer-events-none">
        <div className="inline-flex items-center gap-3">
          <CmykProofBar />
          <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-ink-secondary px-2 py-1">
            SALTAR INTRO →
          </span>
        </div>
      </div>

      {/* Centered compact circular official LG sticker */}
      <div className="relative z-10 flex items-center justify-center">
        <div className="relative w-[200px] h-[200px] sm:w-[224px] sm:h-[224px] rounded-full bg-vinyl border border-diecut shadow-sticker-lift flex items-center justify-center p-6">
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full border border-diecut/80 pointer-events-none"
          />
          <span
            aria-hidden="true"
            className="absolute inset-4 rounded-full border border-dashed border-diecut pointer-events-none"
          />
          <LGLogoMark className="w-28 h-28" />
        </div>
      </div>

      {/* Bottom cue */}
      <div className="absolute bottom-0 inset-x-0 z-20 pb-8 sm:pb-10 flex flex-col items-center gap-2 pointer-events-none">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-vinyl/95 border border-diecut shadow-xs font-mono text-[11px] tracking-[0.15em] text-ink">
          <span className="w-1.5 h-1.5 rounded-full bg-orange" />
          <span>ARRASTRA O TOCA PARA DESPEGAR</span>
        </div>
        <span className="font-mono text-[10px] tracking-[0.14em] text-guide">
          DESPEGA LA ESQUINA ↗ O TOCA EL STICKER
        </span>
      </div>
    </div>
  );
}

const IntroPeelOverlay = dynamic(
  () => import('@/components/canvas/IntroPeelOverlay').then((m) => m.IntroPeelOverlay),
  {
    ssr: false,
    loading: () => <IntroStaticCurtain />,
  },
);

export default function HomePage() {
  const sectionState = useActiveSection();
  const { scrollTo } = useSmoothScroll();
  const [introVisible, setIntroVisible] = useState(true);
  const [introDone, setIntroDone] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  const handlePortalProgress = useCallback((portalProgress: number) => {
    const el = mainRef.current;
    if (!el) return;
    const scale = 0.88 + portalProgress * 0.12;
    el.style.transform = `scale(${scale.toFixed(4)})`;
    el.style.transformOrigin = '50% 45vh';
  }, []);

  const handleIntroComplete = useCallback(() => {
    if (mainRef.current) {
      mainRef.current.style.transform = '';
      mainRef.current.style.transformOrigin = '';
    }
    setIntroVisible(false);
    setIntroDone(true);
  }, []);

  const handleReplayIntro = useCallback(() => {
    scrollTo(0);
    setIntroVisible(true);
  }, [scrollTo]);

  return (
    <>
      <StudioCursor isDarkTheme={sectionState.isDarkTheme} />

      <GlobalScrollBackdrop isDarkTheme={sectionState.isDarkTheme} />

      {introVisible && (
        <IntroPeelOverlay
          visible={introVisible}
          onPortalProgress={handlePortalProgress}
          onComplete={handleIntroComplete}
        />
      )}

      <PrintSheetFrame
        sectionState={sectionState}
        introDone={introDone}
        onReplayIntro={handleReplayIntro}
        onScrollTop={() => scrollTo(0)}
      />

      {!introVisible && (
        <StickerDock
          activeSectionId={sectionState.activeSectionId}
          isBottomDark={sectionState.isBottomDark}
        />
      )}

      <ProjectDetailSheet
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <main ref={mainRef} className="relative z-10 min-h-screen print-grid-subtle">
        <HeroSection readyToAnimate={introDone && !introVisible} />

        <ProjectsSection
          projects={PORTFOLIO_DATA.projects}
          onSelectProject={setSelectedProject}
        />

        <ProcessDarkSection />

        <AboutContactSection />
      </main>
    </>
  );
}
