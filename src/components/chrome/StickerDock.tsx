'use client';

import { motion } from 'motion/react';
import { useSmoothScroll } from '@/components/chrome/SmoothScrollProvider';
import type { SectionId } from '@/hooks/useActiveSection';

interface DockItem {
  id: SectionId;
  label: string;
}

const DOCK_ITEMS: DockItem[] = [
  { id: 'proyectos', label: 'Proyectos' },
  { id: 'proceso', label: 'Proceso' },
  { id: 'sobre-mi', label: 'Sobre mí' },
];

interface StickerDockProps {
  activeSectionId: SectionId;
  isBottomDark: boolean;
}

/**
 * Floating bottom die-cut sticker navigation dock (zero generic top navbar).
 */
export function StickerDock({ activeSectionId, isBottomDark }: StickerDockProps) {
  const { scrollTo } = useSmoothScroll();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[94vw]"
    >
      <div
        className={`flex items-center gap-1.5 sm:gap-2 px-2 py-1.5 rounded-2xl border md:backdrop-blur-md shadow-sticker transition-colors duration-300 ${
          isBottomDark
            ? 'bg-ink/95 md:bg-ink/85 border-paper/15'
            : 'bg-vinyl/95 md:bg-vinyl/88 border-diecut'
        }`}
      >
        {DOCK_ITEMS.map((item) => {
          const isActive = activeSectionId === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              data-cursor="grab"
              onClick={() => scrollTo(`#${item.id}`)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 450, damping: 28 }}
              className={`group relative overflow-hidden rounded-xl px-2.5 sm:px-4 py-2.5 min-h-[42px] whitespace-nowrap font-sans text-xs sm:text-sm font-medium transition-colors duration-200 ${
                isActive
                  ? 'bg-orange text-vinyl font-semibold shadow-xs'
                  : isBottomDark
                    ? 'text-paper/85 hover:text-paper hover:bg-paper/10'
                    : 'text-ink hover:bg-paper-pressed'
              }`}
            >
              <span className="relative z-10">{item.label}</span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute right-0 bottom-0 transition-all duration-200 ${
                  isActive
                    ? 'w-3 h-3 opacity-95'
                    : 'w-2 h-2 opacity-0 group-hover:w-3 group-hover:h-3 group-hover:opacity-90'
                }`}
                style={{
                  background:
                    'linear-gradient(135deg, #FFFFFF 46%, #D8DCE2 50%, rgba(30,37,46,0.22) 56%, transparent 62%)',
                  borderTopLeftRadius: '3px',
                }}
              />
            </motion.button>
          );
        })}

        {/* Primary Contact Peel CTA inside dock */}
        <motion.button
          type="button"
          data-cursor="grab"
          onClick={() => scrollTo('#contacto')}
          whileHover={{ y: -2, rotate: -0.8 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 450, damping: 28 }}
          className={`group relative overflow-hidden rounded-xl px-3 sm:px-4 py-2.5 min-h-[42px] whitespace-nowrap font-sans text-xs sm:text-sm font-semibold border transition-colors duration-200 ${
            isBottomDark
              ? 'bg-paper text-ink border-paper hover:bg-orange hover:text-vinyl hover:border-orange'
              : 'bg-ink text-paper border-ink hover:bg-orange hover:border-orange'
          }`}
        >
          <span className="relative z-10">Contáctame</span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 w-2.5 h-2.5 opacity-85 group-hover:w-3.5 group-hover:h-3.5 transition-all duration-200"
            style={{
              background:
                'linear-gradient(135deg, #FFFFFF 46%, #D8DCE2 50%, rgba(30,37,46,0.22) 56%, transparent 62%)',
              borderTopLeftRadius: '3px',
            }}
          />
        </motion.button>
      </div>
    </nav>
  );
}
