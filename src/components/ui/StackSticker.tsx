interface StackStickerProps {
  label: string;
  accent?: boolean;
  rotation?: number;
}

const ROTATION_STEPS = [-2.5, 1.8, -1.2, 2.6, -1.8];

/**
 * Physical die-cut vinyl stack sticker with organic subtle tilt.
 */
export function StackSticker({ label, accent = false, rotation }: StackStickerProps) {
  const hash = label.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const angle = rotation ?? ROTATION_STEPS[hash % ROTATION_STEPS.length] ?? 0;

  return (
    <span
      style={{ transform: `rotate(${angle}deg)` }}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-[11px] font-medium tracking-tight border shadow-xs select-none transition-transform duration-200 group-hover:rotate-0 ${
        accent
          ? 'bg-orange text-vinyl border-orange'
          : 'bg-vinyl text-ink border-diecut'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${accent ? 'bg-vinyl' : 'bg-orange'}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
