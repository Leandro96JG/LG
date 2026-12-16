'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RegistrationMark } from '@/components/brand/RegistrationMark';
import { ProjectArtwork } from '@/components/ui/ProjectArtwork';
import { StackSticker } from '@/components/ui/StackSticker';
import type { ProjectItem } from '@/data/portfolio';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  CATEGORY_FILTERS,
  countProjectsByCategory,
  filterProjects,
  type ProjectFilterOption,
} from '@/lib/projectsFilter';

gsap.registerPlugin(ScrollTrigger, SplitText);

type ShowcaseViewMode = 'sheets' | 'index';

interface ProjectsSectionProps {
  projects: readonly ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

export function ProjectsSection({ projects, onSelectProject }: ProjectsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cutLineRef = useRef<HTMLDivElement>(null);
  const floatingPreviewRef = useRef<HTMLDivElement>(null);

  const [activeFilter, setActiveFilter] = useState<ProjectFilterOption>('Todos');
  const [viewMode, setViewMode] = useState<ShowcaseViewMode>('sheets');
  const [hoveredProject, setHoveredProject] = useState<ProjectItem | null>(null);
  const reducedMotion = useReducedMotion();

  const counts = useMemo(() => countProjectsByCategory(projects), [projects]);
  const filteredProjects = useMemo(
    () => filterProjects(projects, activeFilter),
    [projects, activeFilter],
  );

  // Plotter cut-line sweep + SplitText heading reveal on scroll
  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !headingRef.current || !cutLineRef.current) return;

    let cancelled = false;
    let ctx: gsap.Context | null = null;

    const init = async () => {
      await document.fonts.ready;
      if (cancelled || !sectionRef.current || !headingRef.current || !cutLineRef.current) return;

      ctx = gsap.context(() => {
        gsap.fromTo(
          cutLineRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'power3.out',
            duration: 0.9,
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 78%',
              once: true,
            },
          },
        );

        SplitText.create(headingRef.current!, {
          type: 'lines,words',
          mask: 'lines',
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.words, {
              yPercent: 105,
              opacity: 0,
              duration: 0.75,
              stagger: 0.05,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: headingRef.current,
                start: 'top 84%',
                once: true,
              },
            });
          },
        });
      }, sectionRef);
    };

    void init();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [reducedMotion]);

  // Floating preview follows cursor smoothly in Index mode
  useEffect(() => {
    const el = floatingPreviewRef.current;
    if (!el || viewMode !== 'index' || reducedMotion) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.25, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.25, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      xTo(e.clientX + 26);
      yTo(e.clientY - 120);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [viewMode, reducedMotion]);

  return (
    <section
      id="proyectos"
      ref={sectionRef}
      className="relative px-6 sm:px-14 lg:px-24 pt-32 pb-28 max-w-7xl mx-auto"
    >
      {/* Plotter horizontal cut guideline */}
      <div className="relative mb-12">
        <div
          ref={cutLineRef}
          className="h-px w-full bg-orange/50 origin-left"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between pt-3 font-mono text-[11px] tracking-[0.16em] text-guide">
          <span className="inline-flex items-center gap-2">
            <RegistrationMark className="w-3.5 h-3.5 text-orange" />
            <span>02 // PROYECTOS SELECCIONADOS</span>
          </span>
          <span>ARCHIVO {filteredProjects.length} / {projects.length}</span>
        </div>
      </div>

      {/* Section Title + Dual Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <h2
            ref={headingRef}
            className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-[-0.03em] text-ink"
          >
            Pliegos de producción
          </h2>
          <p className="font-sans text-base text-ink-secondary mt-3 max-w-xl">
            Proyectos reales en producción: e-commerce con pasarela de pagos, software
            administrativo con firma digital y aplicaciones multiplataforma.
          </p>
        </div>

        {/* View Mode Toggle: Pliegos <-> Índice */}
        <LayoutGroup id="project-view-toggle">
          <div
            role="group"
            aria-label="Modo de visualización de proyectos"
            className="inline-flex self-start items-center p-1 rounded-xl bg-paper-pressed border border-diecut"
          >
            <button
              type="button"
              data-cursor="pointer"
              onClick={() => {
                setViewMode('sheets');
                setHoveredProject(null);
              }}
              className={`relative px-3.5 py-2 rounded-lg font-mono text-xs tracking-wider transition-colors ${
                viewMode === 'sheets' ? 'text-vinyl' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {viewMode === 'sheets' && (
                <motion.span
                  layoutId="view-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-ink"
                />
              )}
              <span className="relative z-10">PLIEGOS</span>
            </button>

            <button
              type="button"
              data-cursor="pointer"
              onClick={() => setViewMode('index')}
              className={`relative px-3.5 py-2 rounded-lg font-mono text-xs tracking-wider transition-colors ${
                viewMode === 'index' ? 'text-vinyl' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {viewMode === 'index' && (
                <motion.span
                  layoutId="view-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-ink"
                />
              )}
              <span className="relative z-10">ÍNDICE</span>
            </button>
          </div>
        </LayoutGroup>
      </div>

      {/* Category Filters */}
      <div
        role="tablist"
        aria-label="Filtrar proyectos por categoría"
        className="flex flex-wrap items-center gap-2 mb-12"
      >
        {CATEGORY_FILTERS.map((category) => {
          const isSelected = activeFilter === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-cursor="pointer"
              onClick={() => setActiveFilter(category)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full font-mono text-xs border transition-all duration-200 ${
                isSelected
                  ? 'bg-ink text-paper border-ink shadow-xs'
                  : 'bg-vinyl text-ink-secondary border-diecut hover:border-ink/40 hover:text-ink'
              }`}
            >
              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-orange" aria-hidden="true" />}
              <span>{category}</span>
              <span className={isSelected ? 'text-paper/65' : 'text-guide'}>
                {counts[category]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dual Showcase Body */}
      <AnimatePresence mode="wait">
        {viewMode === 'sheets' ? (
          <motion.div
            key="sheets-grid"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start"
          >
            {filteredProjects.map((project, index) => {
              const isStaggered = index % 2 === 1;
              return (
                <article
                  key={project.slug}
                  className={isStaggered ? 'md:mt-16' : ''}
                >
                  <button
                    type="button"
                    data-cursor="view"
                    onClick={() => onSelectProject(project)}
                    className="group w-full text-left rounded-2xl bg-vinyl border border-diecut p-5 sm:p-6 shadow-sticker hover:shadow-sticker-lift transition-all duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-orange"
                  >
                    {/* Header metadata */}
                    <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.12em] text-guide mb-4">
                      <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                        <span className="text-orange font-semibold">{project.serial}</span>
                        <span>//</span>
                        <span>{project.category.toUpperCase()}</span>
                      </span>
                      <span>{project.year}</span>
                    </div>

                    {/* Artwork + Pasted Stack Stickers */}
                    <div className="relative">
                      <ProjectArtwork
                        variant={project.artworkVariant}
                        imageUrl={project.imageUrl}
                        title={project.title}
                        domainLabel={project.domainLabel}
                        className="transition-transform duration-500 group-hover:scale-[1.015]"
                      />

                      <div className="flex flex-wrap justify-end gap-1.5 -mt-4 mr-2 relative z-10">
                        {project.stack.slice(0, 3).map((tech, idx) => (
                          <StackSticker
                            key={tech}
                            label={tech}
                            accent={idx === 1}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Title & Summary */}
                    <div className="mt-5">
                      <h3 className="font-display font-bold text-2xl sm:text-[1.65rem] leading-tight tracking-tight text-ink group-hover:text-orange transition-colors">
                        {project.title}
                      </h3>
                      <p className="font-sans text-sm sm:text-base text-ink-secondary mt-2 leading-relaxed">
                        {project.summary}
                      </p>
                    </div>

                    {/* Bottom dashed rule */}
                    <div className="mt-5 pt-3 border-t border-dashed border-diecut flex items-center justify-between font-mono text-[11px] text-ink-secondary">
                      <span>{project.role}</span>
                      <span className="text-orange font-medium group-hover:translate-x-1 transition-transform">
                        ABRIR FICHA ↗
                      </span>
                    </div>
                  </button>
                </article>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="index-list"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            onMouseLeave={() => setHoveredProject(null)}
            className="border-t border-ink/15 divide-y divide-ink/15"
          >
            {filteredProjects.map((project, idx) => {
              const num = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={project.slug}
                  type="button"
                  data-cursor="view"
                  onMouseEnter={() => setHoveredProject(project)}
                  onFocus={() => setHoveredProject(project)}
                  onClick={() => onSelectProject(project)}
                  className="group w-full py-6 sm:py-8 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left transition-colors hover:bg-paper-pressed/60"
                >
                  <div className="flex items-baseline gap-4 sm:gap-6 min-w-0">
                    <span className="font-mono text-xs sm:text-sm text-guide group-hover:text-orange transition-colors">
                      {num} /
                    </span>
                    <span className="font-display font-bold text-2xl sm:text-4xl tracking-tight text-ink group-hover:text-orange transition-colors truncate">
                      {project.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-5 font-mono text-xs text-ink-secondary shrink-0 pl-8 sm:pl-0">
                    <span className="px-2.5 py-1 rounded bg-vinyl border border-diecut">
                      {project.category}
                    </span>
                    <span className="text-guide">[{project.year}]</span>
                    <span className="text-orange opacity-0 group-hover:opacity-100 transition-opacity">
                      ↗
                    </span>
                  </div>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating cursor-following sheet preview in Index mode (desktop only) */}
      <div
        ref={floatingPreviewRef}
        aria-hidden="true"
        className={`hidden lg:block fixed top-0 left-0 z-30 w-[300px] pointer-events-none transition-opacity duration-200 ${
          viewMode === 'index' && hoveredProject ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {hoveredProject && (
          <div className="rounded-2xl bg-vinyl border border-diecut p-3 shadow-sticker-lift rotate-2">
            <ProjectArtwork
              variant={hoveredProject.artworkVariant}
              imageUrl={hoveredProject.imageUrl}
              title={hoveredProject.title}
              domainLabel={hoveredProject.domainLabel}
            />
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {hoveredProject.stack.slice(0, 3).map((tech, idx) => (
                <StackSticker key={tech} label={tech} accent={idx === 1} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
