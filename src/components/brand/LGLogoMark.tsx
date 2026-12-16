import type { HTMLAttributes } from 'react';

interface LGLogoMarkProps extends HTMLAttributes<HTMLSpanElement> {
  inverted?: boolean;
}

/**
 * Official LG brand monogram using the user's supplied artwork.
 */
export function LGLogoMark({
  inverted = false,
  className = 'w-10 h-10',
  ...props
}: LGLogoMarkProps) {
  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden rounded-lg transition-colors duration-300 ${
        inverted ? 'bg-white p-0.5 shadow-xs' : 'bg-transparent'
      } ${className}`}
      {...props}
    >
      <img
        src="/brand/lg-logo-mark.jpg"
        alt="Logo LG"
        className={`w-full h-full object-contain select-none ${
          inverted ? '' : 'mix-blend-multiply'
        }`}
        draggable={false}
      />
    </span>
  );
}

interface LGPrintStudioLockupProps {
  compact?: boolean;
  className?: string;
}

/**
 * Official horizontal LG Print Studio lockup using the user's supplied artwork.
 */
export function LGPrintStudioLockup({ compact = false, className = '' }: LGPrintStudioLockupProps) {
  return (
    <span
      className={`inline-flex items-center overflow-hidden select-none ${
        compact ? 'w-44 h-12' : 'w-56 h-14'
      } ${className}`}
    >
      <img
        src="/brand/lg-logo-horizontal.jpg"
        alt="LG Print Studio — stickers, logos y etiquetas"
        className="w-full h-full object-cover object-center scale-[1.08] mix-blend-multiply"
        draggable={false}
      />
    </span>
  );
}
