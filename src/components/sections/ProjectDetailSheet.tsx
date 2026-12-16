'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { RegistrationMark } from '@/components/brand/RegistrationMark';
import { useSmoothScroll } from '@/components/chrome/SmoothScrollProvider';
import { PeelButton } from '@/components/ui/PeelButton';
import { ProjectArtwork } from '@/components/ui/ProjectArtwork';
import { StackSticker } from '@/components/ui/StackSticker';
import type { ProjectItem } from '@/data/portfolio';

interface ProjectDetailSheetProps {
  project: ProjectItem | null;
  onClose: () => void;
}

/**
 * Instant editorial drawer sheet displaying full project specs without losing scroll position.
 */
export function ProjectDetailSheet({ project, onClose }: ProjectDetailSheetProps) {
  const { stopScroll, startScroll } = useSmoothScroll();

  useEffect(() => {
    if (!project) return;
    stopScroll();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      startScroll();
    };
  }, [project, stopScroll, startScroll, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ficha técnica de ${project.title}`}
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/45 backdrop-blur-xs"
          />

          {/* Editorial Sheet Panel */}
          <motion.aside
            data-lenis-prevent
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="relative z-10 w-full max-w-2xl h-full overflow-y-auto bg-paper text-ink border-l border-diecut shadow-2xl p-6 sm:p-10"
          >
            {/* Top Sheet Header */}
            <div className="flex items-center justify-between pb-5 border-b border-dashed border-diecut">
              <div className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.14em] text-ink-secondary">
                <RegistrationMark className="w-4 h-4 text-orange" />
                <span>
                  {project.serial} // {project.category.toUpperCase()} · {project.year}
                </span>
              </div>
              <button
                type="button"
                data-cursor="pointer"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg border border-diecut bg-vinyl font-mono text-xs text-ink hover:border-orange hover:text-orange transition-colors"
              >
                CERRAR ✕
              </button>
            </div>

            {/* Title & Subtitle */}
            <div className="mt-7 space-y-3">
              <h3 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-ink">
                {project.title}
              </h3>
              <p className="font-sans text-base sm:text-lg text-ink-secondary leading-relaxed">
                {project.subtitle}
              </p>
              <div className="font-mono text-xs text-guide">ROL: {project.role}</div>
            </div>

            {/* Enlarged Artwork */}
            <div className="mt-6">
              <ProjectArtwork
                variant={project.artworkVariant}
                imageUrl={project.imageUrl}
                title={project.title}
                domainLabel={project.domainLabel}
              />
            </div>

            {/* Key Metrics Row */}
            <div className="grid grid-cols-3 gap-3 mt-6">
              {project.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl bg-vinyl border border-diecut p-3.5"
                >
                  <div className="font-display font-extrabold text-xl sm:text-2xl text-orange">
                    {metric.value}
                  </div>
                  <div className="font-mono text-[11px] text-ink-secondary mt-1 leading-snug">
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Challenge & Solution */}
            <div className="mt-8 space-y-6">
              <div>
                <h4 className="font-mono text-xs tracking-[0.14em] text-guide uppercase mb-2">
                  01 // El Reto Técnico
                </h4>
                <p className="font-sans text-sm sm:text-base text-ink leading-relaxed">
                  {project.challenge}
                </p>
              </div>
              <div>
                <h4 className="font-mono text-xs tracking-[0.14em] text-guide uppercase mb-2">
                  02 // Solución &amp; Arquitectura
                </h4>
                <p className="font-sans text-sm sm:text-base text-ink leading-relaxed">
                  {project.solution}
                </p>
              </div>
            </div>

            {/* Stack Stickers */}
            <div className="mt-8 pt-6 border-t border-dashed border-diecut">
              <div className="font-mono text-xs tracking-[0.14em] text-guide uppercase mb-3">
                Stack utilizado
              </div>
              <div className="flex flex-wrap gap-2">
                {project.stack.map((tech, idx) => (
                  <StackSticker key={tech} label={tech} accent={idx === 0} />
                ))}
              </div>
            </div>

            {/* External Links */}
            <div className="mt-8 pt-6 border-t border-diecut flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-3">
                <PeelButton
                  href={project.demoUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="orange"
                >
                  {project.slug === 'pulgapp' ? 'Ver Releases ↗' : 'Ver Sitio en Vivo ↗'}
                </PeelButton>
                <PeelButton
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="vinyl"
                >
                  Repositorio
                </PeelButton>
              </div>
              {project.isPlaceholderLinks && (
                <span className="font-mono text-[10px] text-guide">
                  * Enlaces curados editables en src/data/portfolio.ts
                </span>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
